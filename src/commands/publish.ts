// Publish a note: read it, make it a post, send it to the site, and keep the
// post's address in the note.
import { createHash } from 'crypto';
import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { homedir } from 'os';
import { basename, join } from 'path';
import { FileSystemAdapter, MarkdownView, Notice, parseYaml, type App, type TFile } from 'obsidian';
import {
	bibliographyKeys,
	checkArgs,
	goesIn,
	hardLineBreaks,
	isBibFile,
	linkPosts,
	lostCitations,
	lostDialog,
	missingBibliography,
	missingStyle,
	notBibFile,
	noteText,
	noteStyle,
	obsidianVault,
	pandocFor,
	prepare,
	resourcePath,
	runCheck,
	settingPath,
	splitFrontmatter,
	stripComments,
	stylePath,
	unshown,
	wikilinks,
	withFiles,
	type LostDialog,
	type Said,
	type Unshown,
	type Vault,
} from 'obsidian-citation-core';
import postReferences from '../../pandoc/post-references.lua';
import { ownNote, postArgs, postLinks, postMetadata, postProperties, readReferences, unpublished, type Format } from '../core/post';
import { actionBody, ConflictError, createBody, imageType, images, listed, multipart, onSite, placeholders, postFormat, PublishError, RefusedError, siteHost, unknownCategories, updateBody, withAddresses, withUploads, type Post, type Response } from '../core/micropub';
import { send } from '../http';
import { categoriesOf, connect, isDraft, post, sourceOf, upload, type Site } from '../site';
import { choose, confirm } from '../ui/confirm';
import { ask } from '../ui/prompt';
import { linkingPosts } from '../core/links';
import { forgotten, moved, readSending, sent, type Sending } from '../core/sending';
import { readUploads, uploadedTo, withoutUpload, withUpload, type Uploads } from '../core/uploads';
import { SETTINGS_TAB } from '../core/settings';
import { asksWhatKind, changes, draftOnSite, draftRefusal, imageRefusal, saysUnshown, sentStatus, SHOWS_LATER, UNSHOWN, unshownList, updatedNotice, updateSummary, whenUnchanged, type Send } from '../core/steps';
import { addressOf, brokenProperties, goesPublic, linkable, notRecorded, POST_PROPERTY, refusal, STATUS_PROPERTY, statusOf, type Change, type PostStatus } from '../core/status';
import type { Context } from '../context';

/** How long a new post may take to go live before In the Open stops waiting. */
const WAIT = 5 * 60_000;

/** The site, with its token from Obsidian's keychain. */
export async function site(context: Context): Promise<Site> {
	const { app, settings } = context;
	siteHost(settings.site);
	// Trimmed, as the receiver trims its own copy: a token pasted with a line
	// break after it is still the same token.
	const token = settings.token === '' ? null : (app.secretStorage.getSecret(settings.token)?.trim() ?? null);
	if (token === null || token === '') throw new PublishError("Choose your site's token in Settings → In the Open first.");
	return connect(settings.site, token);
}

/** The address of the note's post, or null when it has none. */
export function postOf(context: Context, file: TFile): string | null {
	return addressOf(context.app.metadataCache.getFileCache(file)?.frontmatter);
}

/**
 * Publish a note, or send it as a draft, which only its address leads to until
 * it's published. True when this made the note public for the first time.
 */
export async function publish(context: Context, file: TFile, draft: boolean): Promise<boolean> {
	const { app, settings } = context;
	const adapter = app.vault.adapter;
	if (!(adapter instanceof FileSystemAdapter)) throw new PublishError('Publishing needs the desktop app.');
	// Checked before the summary is asked for and written into the note.
	const host = siteHost(settings.site);
	await checkProperties(context, file, draft ? 'draft' : 'publish');
	const refused = refusal(draft ? 'draft' : 'publish', statusOf(app.metadataCache.getFileCache(file)?.frontmatter), file.basename);
	if (refused !== null) throw new PublishError(refused);
	if (!(await goOnAsNew(context, file, host))) return false;
	const vault = adapter.getBasePath();
	const home = homedir();

	const bibliography = settings.bibliography ? settingPath(settings.bibliography, vault, home) : null;
	if (bibliography !== null && !isBibFile(bibliography)) {
		throw new PublishError(notBibFile(basename(bibliography), 'In the Open'));
	}
	if (bibliography !== null && !existsSync(bibliography)) throw new PublishError(missingBibliography(bibliography, 'publish'));
	const csl = settings.csl ? stylePath(settings.csl, vault, home) : null;
	if (csl && !existsSync(csl)) throw new PublishError(missingStyle(csl, SETTINGS_TAB));

	const summary = await summaryOf(context, file);
	if (summary === null) return false;

	const existing = postOf(context, file);
	// Checked against the site before anything is made or sent: a category it
	// doesn't have would be refused only after the images and pandoc.
	const categories = postProperties(app.metadataCache.getFileCache(file)?.frontmatter).categories;
	const { target, online, known } = await showing(`Asking ${host} what it takes…`, async () => {
		const target = await site(context);
		const online = existing === null ? null : await sourceOf(target, existing);
		return { target, online, known: categories.length > 0 ? await categoriesOf(target) : null };
	});
	const unknown = known === null ? [] : unknownCategories(categories, known);
	if (known !== null && unknown.length > 0 && !(await confirmCategories(context, file, host, unknown, known))) return false;
	const sending: Send = { name: file.basename, host, draft, existing, wasDraft: draftOnSite(target.config.drafts, online) };
	const { wasDraft } = sending;
	const refusedDraft = draftRefusal(sending, target.config.drafts);
	if (refusedDraft !== null) throw new PublishError(refusedDraft);
	const format: Format = postFormat(target.config);

	// The editor's text when the note is open in one, since the file can be a
	// couple of seconds behind what you just typed.
	const text = await noteText(app, file);
	// Embedded notes stay out of a post, and are listed below: a note you
	// embed may be one you never meant for the web. So the vault reads none.
	const vaultSeen = obsidianVault({ metadataCache: app.metadataCache, adapter }, file.path, (yaml) => {
		try {
			return parseYaml(yaml) as unknown;
		} catch {
			throw new PublishError(brokenProperties(file.basename, draft ? 'draft' : 'publish'));
		}
	});
	const lookup: Vault = { ...vaultSeen, read: undefined };
	// Only a post on this site: a note published somewhere else is a note
	// without a post here.
	const linkedPost = (linkpath: string) => {
		const dest = app.metadataCache.getFirstLinkpathDest(linkpath, file.path);
		const url = dest && linkable(statusOf(app.metadataCache.getFileCache(dest)?.frontmatter)) ? postOf(context, dest) : null;
		return url !== null && onSite(url, settings.site) ? url : null;
	};
	const notes = csl !== null && noteStyle(await styleText(csl));
	const prepared = prepare(text, lookup, {
		keyProperty: settings.keyProperty,
		metadata: (frontmatter, title) => postMetadata(frontmatter, title, file.basename, notes, format),
	});
	// A link to a note with a post here goes to that post, unless it's a paper.
	const posted = linkPosts(prepared.markdown, postLinks(prepared.linkOf, linkedPost));

	const pandoc = await pandocFor(settings.pandocPath, vault, SETTINGS_TAB);
	// Every time, for a pandoc that turns some citations into text.
	if (pandoc.notice) new Notice(pandoc.notice, 0);
	const reading = { bibliography, resourcePath: resourcePath(adapter, file), hardLineBreaks: await hardLineBreaks(app) };
	const files = { ...prepared, bibliographyKeys: await bibliographyKeys(bibliography === null ? [] : [bibliography], 'In the Open') };
	const own = { 'post-references.lua': postReferences };

	// What pandoc turns into words, as the filter itself reports it: citations
	// about to be lost, and links to notes of your own without a post here.
	const report = await withFiles(files, own, (on) => runCheck(pandoc, checkArgs({ ...on, ...reading, extra: [], output: on.checked }), posted, on.checked), { fonts: false });
	const lost = lostDialog(lostCitations(report, prepared.linkOf), report.keys, bibliography === null ? null : basename(bibliography), { verb: 'Publish', shows: 'show' });
	const notPosted = unpublished(wikilinks(prepared.markdown), ownNote(report.lost, prepared.linkOf, (linkpath) => lookup.resolve(linkpath)?.path ?? null), linkedPost);
	const count = (lost?.count ?? 0) + notPosted.length;
	if (count > 0 && !(await confirmMissing(context, lost, notPosted, count))) return false;
	const shown = unshown(stripComments(splitFrontmatter(text).body), format, (target) => goesIn(lookup, target));
	if (saysUnshown(sending, shown) && !(await confirmUnshown(context, shown))) return false;

	const pictures = images(posted);
	const media = target.config.mediaEndpoint;
	const refusedImages = imageRefusal(pictures, host, media);
	if (refusedImages !== null) throw new PublishError(refusedImages);

	// An image the site has already, uploaded from this device before, goes in
	// by its address, found by a fingerprint of its content, as long as the site
	// still serves it. Each other image is uploaded only once the post is sure
	// to go. Until then a placeholder stands in for it, which the comparison
	// ignores.
	const fingerprints = new Map<string, string>();
	for (const { path } of pictures) if (!fingerprints.has(path)) fingerprints.set(path, fingerprint(await imageData(path)));
	const upAlready = await siteHas(app, settings.site, fingerprints);
	const stand = new Map([...placeholders(pictures)].filter(([path]) => !upAlready.has(path)));
	let body: Post = await showing(`Preparing ${file.basename}…`, async () => {
		const markdown = withAddresses(posted, new Map([...upAlready, ...stand]));
		const { content, references } = await withFiles(
			files,
			own,
			async (on) => {
				const output = join(on.folder, `post${format === 'markdown' ? '.md' : '.html'}`);
				const references = join(on.folder, 'references.json');
				await pandoc.run(postArgs(format, { ...on, ...reading, postReferences: on['post-references.lua'], csl, references, output }), markdown);
				return {
					content: await readFile(output, 'utf8'),
					references: format === 'markdown' && existsSync(references) ? readReferences(await readFile(references, 'utf8')) : null,
				};
			},
			{ fonts: false },
		);

		const properties = postProperties(app.metadataCache.getFileCache(file)?.frontmatter);
		const title = typeof prepared.metadata.title === 'string' ? prepared.metadata.title : file.basename;
		return {
			title,
			summary,
			content,
			format,
			categories: properties.categories,
			slug: properties.slug,
			references,
			status: sentStatus(sending),
		};
	});

	const changed = changes(sending, body, online);
	const unchanged = whenUnchanged(changed, stand.size);
	if (unchanged !== 'send') {
		if (unchanged === 'up to date') {
			new Notice(`${file.basename} is up to date. Your site already has it just as it is in the note.`, 10000);
			return false;
		}
		if (!(await confirmUnchanged(context, file, stand.size))) return false;
	}

	let updated: Date | null = null;
	if (existing !== null && asksWhatKind(sending)) {
		const answer = await askWhatKind(context, file, existing, changed);
		if (answer === null) return false;
		if (answer === 1) updated = new Date();
	}

	if (stand.size > 0) body = withUploads(body, stand, await uploadImages(context, target, stand, fingerprints));

	const response = await sendPost(context, file, sending, target, body, updated);
	if (response === null) return false;
	if (existing !== null) {
		await record(context, file, notRecorded(file.basename, host, draft ? 'draft' : 'publish'), draft ? 'draft' : 'published');
		new Notice(updatedNotice(sending), 10000);
		return goesPublic(true, wasDraft, draft);
	}
	await keepAddress(context, file, sending, target, response);
	return goesPublic(false, false, draft);
}

/**
 * Whether to go on with a note as a new post. One sent before, whose address
 * never came back into the note, may be on the site already, so it's asked
 * about before a second one is made: given its address, the note knows its
 * post again, and this publish stops there.
 */
async function goOnAsNew(context: Context, file: TFile, host: string): Promise<boolean> {
	const { app } = context;
	if (postOf(context, file) !== null) {
		forget(app, file.path);
		return true;
	}
	if (sendingOf(app)[file.path] === undefined) return true;
	const answer = await choose(
		app,
		`Is ${file.basename} on your site already?`,
		(el) => {
			el.createEl('p', { text: `The last time you published ${file.basename}, its address didn't make it back into the note. The post may be on your site already.` });
			el.createEl('p', { text: "If it is, give its address, and the note knows its post again. Publishing it as new could make a second post, or your site may turn it down." });
		},
		['Publish it as new', 'Give its address'],
	);
	if (answer === null) return false;
	if (answer === 1) {
		await relink(context, file, host);
		return false;
	}
	forget(app, file.path);
	return true;
}

/**
 * The note's summary, or null when you'd rather not give one. Asked for
 * before anything is sent, and kept in the note, so it's asked once. The
 * metadata cache may not have the new property yet when the post is put
 * together, so the answer is used as it is.
 */
async function summaryOf(context: Context, file: TFile): Promise<string | null> {
	const { app } = context;
	const summary = postProperties(app.metadataCache.getFileCache(file)?.frontmatter).summary;
	if (summary !== null) return summary;
	const answer = await ask(app, {
		title: `A summary for ${file.basename}`,
		description: 'One sentence about the post, for your site to show under its title and in its feed. In the Open saves it in the note, as its summary property.',
		placeholder: 'What the post is about',
		cta: 'Save',
	});
	if (answer === null) return null;
	await writeProperties(
		context,
		file,
		(frontmatter) => {
			frontmatter.summary = answer;
		},
		brokenProperties(file.basename, 'publish'),
	);
	return answer;
}

// Failing to read the style or an image is not a bug: the file is locked,
// can't be read, or is a folder.

/** The citation style's file. */
async function styleText(csl: string): Promise<string> {
	try {
		return await readFile(csl, 'utf8');
	} catch (error) {
		const why = error instanceof Error ? error.message : String(error);
		throw new PublishError(`In the Open couldn't read the citation style. Check that you can open the file, or choose another style in ${SETTINGS_TAB} → Citation style. (${csl}: ${why})`);
	}
}

/** An image's file, for its fingerprint and its upload. */
async function imageData(path: string): Promise<Buffer> {
	try {
		return await readFile(path);
	} catch (error) {
		const why = error instanceof Error ? error.message : String(error);
		throw new PublishError(`In the Open couldn't read the image ${basename(path)}. Check that you can open the file, then try again. (${path}: ${why})`);
	}
}

/**
 * Upload each image that stands in the post as a placeholder, and give the
 * address each went to, by its path.
 */
async function uploadImages(context: Context, target: Site, stand: Map<string, string>, fingerprints: Map<string, string>): Promise<Map<string, string>> {
	const { app, settings } = context;
	const media = target.config.mediaEndpoint;
	return showing(`Uploading ${stand.size === 1 ? 'an image' : `${stand.size} images`}…`, async () => {
		const uploaded = new Map<string, string>();
		for (const path of stand.keys()) {
			const data = await imageData(path);
			const address = await upload(target, media ?? '', (boundary) => multipart(basename(path), imageType(path) ?? '', data, boundary));
			uploaded.set(path, address);
			// Remembered at once, so an image that went up isn't sent again, even if the post fails.
			keep(app, UPLOADS, withUpload(uploadsOf(app), settings.site, fingerprints.get(path) ?? fingerprint(data), address));
		}
		return uploaded;
	});
}

/**
 * Send the post, as a create or an update, and give the site's answer. A post
 * changed on the site since is replaced only when you say so: null when you
 * don't.
 */
async function sendPost(context: Context, file: TFile, sending: Send, target: Site, body: Post, updated: Date | null): Promise<Response | null> {
	const { app } = context;
	const { existing } = sending;
	const sendingText = sending.draft ? `Sending the draft of ${file.basename}…` : `Publishing ${file.basename}…`;
	const send = (overwrite: boolean) => showing(sendingText, () => post(target, existing === null ? createBody(body) : updateBody(existing, body, updated, overwrite)));
	// Until the note has its new post's address: if that never happens, the
	// next publish asks before it makes a second post.
	if (existing === null) remember(app, file.path);
	try {
		return await send(false);
	} catch (error) {
		// Turned down, so there is no post to lose track of.
		if (existing === null && error instanceof RefusedError) forget(app, file.path);
		// Changed on the site since it was last sent: replacing that is asked.
		if (!(error instanceof ConflictError) || existing === null) throw error;
		const replace = await confirm(
			app,
			`${file.basename} was changed on your site`,
			(el) => {
				el.createEl('p', { text: `It was changed on your site since you last published it, by hand or by another tool. Your site says: ${error.message}.` });
				el.createEl('p', { text: 'Replacing it sends the note as it is, and that change is lost. To keep the change, copy it into the note first, then publish again.' });
			},
			'Replace it',
		);
		if (!replace) return null;
		return await send(true);
	}
}

/**
 * Write a new post's address into its note, and say when the post is up. The
 * post is on the site from here on: a note that doesn't learn its address
 * would make a second post the next time it's published.
 */
async function keepAddress(context: Context, file: TFile, sending: Send, target: Site, response: Response): Promise<void> {
	const { app } = context;
	const { host, draft } = sending;
	const location = response.headers.location;
	let url: string;
	try {
		url = new URL(location ?? '', target.endpoint).href;
		if (location === undefined) throw new Error('no Location');
	} catch {
		throw new PublishError(`${host} took the post but didn't say where it is, so ${file.basename} doesn't know its address. Find the post on your site and put its address in the note's ${POST_PROPERTY} property. Publishing again without it would make a second post.`);
	}
	try {
		// Said after "couldn't be written into the note:" below.
		await record(context, file, "its properties have a mistake in them. Open the note in source mode, where Obsidian shows what's wrong", draft ? 'draft' : 'published', url);
		forget(app, file.path);
	} catch (error) {
		throw new PublishError(`${file.basename} is on your site, at ${url}, but its address couldn't be written into the note: ${error instanceof Error ? error.message : String(error)}. Put the address in the note's ${POST_PROPERTY} property yourself. Publishing again without it would make a second post.`);
	}
	// Waited for on its own, with its own notices: what's next for the note, such
	// as publishing its draft, is offered at once rather than after the build.
	if (response.status === 202) void waitForIt(file.basename, url, draft);
	else live(file.basename, url, draft);
}

/** Withdraw the note's post, or bring it back. A draft is discarded instead. */
export async function withdraw(context: Context, file: TFile, back: boolean): Promise<void> {
	// First: a note with broken properties has no address Obsidian can read.
	await checkProperties(context, file, back ? 'restore' : 'withdraw');
	const url = postOf(context, file);
	if (url === null) throw new PublishError(`${file.basename} isn't published. It has no ${POST_PROPERTY} property.`);
	const refused = refusal(back ? 'restore' : 'withdraw', statusOf(context.app.metadataCache.getFileCache(file)?.frontmatter), file.basename);
	if (refused !== null) throw new PublishError(refused);
	const host = siteHost(context.settings.site);
	// Asking the site comes before any dialog, so it says so: it can take a
	// moment, and a command that shows nothing looks like one that didn't run.
	const { target, draft } = await showing(`Asking your site about ${file.basename}…`, async () => {
		const target = await site(context);
		return { target, draft: !back && (await isDraft(target, url)) };
	});
	if (draft) {
		const yes = await confirm(
			context.app,
			`Discard the draft of ${file.basename}?`,
			(el) => el.createEl('p', { text: `It was never published, so your site deletes it, and In the Open removes its address from the note (${url}).` }),
			'Discard',
		);
		if (!yes) return;
		await showing(`Discarding the draft of ${file.basename}…`, () => post(target, actionBody('delete', url)));
		await record(context, file, notRecorded(file.basename, host, 'discard'), 'unpublished', null);
		new Notice(`Discarded the draft of ${file.basename}.`, 10000);
		return;
	}
	let reason = '';
	if (!back) {
		const answer = await ask(context.app, {
			title: `Withdraw ${file.basename}?`,
			description: `It leaves your site's lists and feed, and its page says it was withdrawn. Its address, ${url}, keeps working, so links and citations to it still lead there. If you say why, your site can show that on the page too.`,
			placeholder: 'Why, for its readers (optional)',
			cta: 'Withdraw',
			optional: true,
		});
		if (answer === null) return;
		reason = answer;
	}
	// The site checks, commits and pushes before it answers, which takes a few
	// seconds.
	await showing(back ? `Restoring ${file.basename}…` : `Withdrawing ${file.basename}…`, () =>
		post(target, actionBody(back ? 'undelete' : 'delete', url, reason)),
	);
	await record(context, file, notRecorded(file.basename, host, back ? 'restore' : 'withdraw'), back ? 'published' : 'withdrawn');
	new Notice(`${back ? 'Restored' : 'Withdrew'} ${file.basename}. ${SHOWS_LATER}`, 10000);
}

/** A notice that stays while the work runs, and goes when it's done or fails. */
export async function showing<T>(text: string, work: () => Promise<T>): Promise<T> {
	const notice = new Notice(text, 0);
	try {
		return await work();
	} finally {
		notice.hide();
	}
}

/**
 * The posts to update now that `file` is public, after asking: the published
 * posts that link to it, which show that link as words. Empty when there are
 * none, or the answer is no.
 */
export async function linkingToUpdate(context: Context, file: TFile): Promise<TFile[]> {
	const { app } = context;
	await settled(app, file);
	const statusAt = (path: string) => {
		const note = app.vault.getFileByPath(path);
		return note === null ? null : statusOf(app.metadataCache.getFileCache(note)?.frontmatter);
	};
	const posts = linkingPosts(file.path, app.metadataCache.resolvedLinks, statusAt)
		.map((path) => app.vault.getFileByPath(path))
		.filter((note): note is TFile => note !== null);
	if (posts.length === 0) return [];
	const one = posts.length === 1;
	const update = await confirm(
		app,
		one ? `A post links to ${file.basename}` : `${posts.length} posts link to ${file.basename}`,
		(el) => {
			el.createEl('p', {
				text: one
					? `It went out before ${file.basename} had a post, and shows the link as plain words. Update it, and the link leads to the new post:`
					: `They went out before ${file.basename} had a post, and show the links as plain words. Update them, and the links lead to the new post:`,
			});
			const ul = el.createEl('ul');
			for (const post of posts) ul.createEl('li', { text: post.basename });
			el.createEl('p', {
				text: one
					? "It's sent as its note is now, with any other changes you've made since. You'll get the usual questions for an update."
					: "Each is sent as its note is now, with any other changes you've made since. You'll get the usual questions for an update, one post at a time.",
			});
		},
		one ? 'Update it' : 'Update them',
	);
	return update ? posts : [];
}

/**
 * Until the metadata cache has the note's new address and status, which the
 * links to it are read by, or a few seconds at most.
 */
function settled(app: App, file: TFile): Promise<void> {
	const ready = () => linkable(statusOf(app.metadataCache.getFileCache(file)?.frontmatter));
	if (ready()) return Promise.resolve();
	return new Promise((resolve) => {
		const done = () => {
			app.metadataCache.offref(ref);
			window.clearTimeout(timer);
			resolve();
		};
		const ref = app.metadataCache.on('changed', (changed) => {
			if (changed === file && ready()) done();
		});
		const timer = window.setTimeout(done, 5000);
	});
}

/**
 * Link the note to a post it lost track of, at the address you give, once that
 * address shows a page on your site. Its status is asked of the site, since a
 * draft has a page too.
 */
async function relink(context: Context, file: TFile, host: string): Promise<void> {
	const { app, settings } = context;
	const answer = await ask(app, {
		title: `Where is ${file.basename}?`,
		description: "Find the post on your site, and paste its address here. In the Open checks that it's there before it writes it into the note.",
		placeholder: `${settings.site}/…`,
		cta: 'Link it',
	});
	if (answer === null) return;
	const url = answer.trim();
	if (!onSite(url, settings.site)) throw new PublishError(`${url} isn't an address on ${host}. Paste the address of the post on your site, starting with ${settings.site}/.`);
	if (!(await showing(`Looking for ${file.basename} on ${host}…`, () => shows(url)))) {
		throw new PublishError(`There's no post at ${url}, or ${host} didn't show it. Open the address in a browser to check it, then try again.`);
	}
	const draft = await isDraft(await site(context), url);
	await record(context, file, brokenProperties(file.basename, 'link'), draft ? 'draft' : 'published', url);
	forget(app, file.path);
	new Notice(`${file.basename} knows its post again, at ${url}. Publish it again to update the post with what's in the note.`, 10000);
}

/** Kept in this vault's local storage, on this device, by `key`. Nothing to keep takes the key out. */
function keep(app: App, key: string, value: object): void {
	app.saveLocalStorage(key, Object.keys(value).length > 0 ? value : null);
}

/** Where the images uploaded are kept: this vault's local storage, on this device. */
const UPLOADS = 'in-the-open-uploads';

function uploadsOf(app: App): Uploads {
	return readUploads(app.loadLocalStorage(UPLOADS));
}

/** Whether the address shows a page: an answer of 200. A request that fails is a no. */
async function shows(url: string): Promise<boolean> {
	return (await send(url).catch(() => null))?.status === 200;
}

/** A fingerprint of a file's content: two files alike have the same one. */
function fingerprint(data: Uint8Array): string {
	return createHash('sha256').update(data).digest('hex');
}

/**
 * The address on the site of each image it has already, by the image's path:
 * one uploaded from this device, whose address still answers. One that
 * doesn't, perhaps removed by hand, is forgotten, so it's uploaded again.
 */
async function siteHas(app: App, site: string, fingerprints: Map<string, string>): Promise<Map<string, string>> {
	const known = new Map<string, string>();
	for (const [path, print] of fingerprints) {
		const address = uploadedTo(uploadsOf(app), site, print);
		if (address === null) continue;
		if (await shows(address)) known.set(path, address);
		else keep(app, UPLOADS, withoutUpload(uploadsOf(app), site, print));
	}
	return known;
}

/** Where the new posts sent without hearing back are kept: this vault's local storage, on this device. */
const SENDING = 'in-the-open-sending';

function sendingOf(app: App): Sending {
	return readSending(app.loadLocalStorage(SENDING));
}

function remember(app: App, path: string): void {
	keep(app, SENDING, sent(sendingOf(app), path, new Date()));
}

function forget(app: App, path: string): void {
	const sending = sendingOf(app);
	if (sending[path] !== undefined) keep(app, SENDING, forgotten(sending, path));
}

/** A note renamed or moved keeps what was remembered about its send. */
export function noteMoved(app: App, from: string, to: string): void {
	const sending = sendingOf(app);
	if (sending[from] !== undefined) keep(app, SENDING, moved(sending, from, to));
}

/** A note deleted takes what was remembered about its send with it. */
export function noteDeleted(app: App, path: string): void {
	forget(app, path);
}

/**
 * Write where the note's post stands, and its address: a new one, or null to
 * forget it. `broken` is said when the note's properties have a mistake in them.
 */
function record(context: Context, file: TFile, broken: string, status: PostStatus, url?: string | null): Promise<void> {
	return writeProperties(
		context,
		file,
		(frontmatter) => {
			if (url === null) delete frontmatter[POST_PROPERTY];
			else if (url !== undefined) frontmatter[POST_PROPERTY] = url;
			frontmatter[STATUS_PROPERTY] = status;
		},
		broken,
	);
}

/**
 * Change the note's properties, after saving every editor that has it open.
 *
 * An editor with typing it hasn't saved yet, or that another plugin is
 * rewriting on save, holds a different note from the file. Writing the file
 * under it makes Obsidian merge the two, and a merge of two edited
 * properties blocks once left a note with two of them. Saved first, the
 * editor and the file agree, and there is nothing to merge.
 *
 * Obsidian can't change properties with a mistake in them, and then `broken`
 * is said. Each command checks them first (`checkProperties`), so this is for
 * a mistake typed while the command ran.
 */
export async function writeProperties(context: Context, file: TFile, change: (frontmatter: Record<string, unknown>) => void, broken: string): Promise<void> {
	const { app } = context;
	for (const leaf of app.workspace.getLeavesOfType('markdown')) {
		if (leaf.view instanceof MarkdownView && leaf.view.file === file) await leaf.view.save();
	}
	try {
		await app.fileManager.processFrontMatter(file, change);
	} catch (error) {
		if (!(await propertiesRead(app, file))) throw new PublishError(broken);
		throw error;
	}
}

/**
 * Stop before anything is asked or sent when the note's properties have a
 * mistake in them: the command ends by writing into them, which Obsidian
 * can't do then.
 */
export async function checkProperties(context: Context, file: TFile, change: Change): Promise<void> {
	if (!(await propertiesRead(context.app, file))) throw new PublishError(brokenProperties(file.basename, change));
}

/**
 * Whether the note's properties are valid YAML. From the editor when the note
 * is open in one, and found by the core's `splitFrontmatter`, as the post
 * finds them.
 */
async function propertiesRead(app: App, file: TFile): Promise<boolean> {
	const { yaml } = splitFrontmatter(await noteText(app, file));
	return yaml === null || parses(yaml);
}

/** Whether `yaml` is valid, as Obsidian reads properties. */
export function parses(yaml: string): boolean {
	try {
		parseYaml(yaml);
		return true;
	} catch {
		return false;
	}
}

/**
 * Ask for the new post until it answers, and say when it's up, or that it
 * isn't yet. Never fails: a request that goes wrong is one more try.
 */
async function waitForIt(name: string, url: string, draft: boolean): Promise<void> {
	const waiting = new Notice(`Sent ${name}. Waiting for the site to put it up…`, 0);
	const until = Date.now() + WAIT;
	try {
		while (Date.now() < until) {
			await new Promise((resolve) => window.setTimeout(resolve, 5000));
			if (await shows(url)) {
				live(name, url, draft);
				return;
			}
		}
	} finally {
		waiting.hide();
	}
	new Notice(`${name} still isn't up after ${WAIT / 60_000} minutes. Your site took it, so it's probably still being built. Have a look at ${url} in a while.`, 0);
}

function live(name: string, url: string, draft: boolean): void {
	const fragment = createFragment((el) => {
		el.createDiv({ text: draft ? `The draft of ${name} is up. Only people with its address can find it:` : `${name} is live` });
		el.createEl('a', { text: url, href: url });
	});
	new Notice(fragment, 15000);
}

/**
 * The categories the site doesn't have yet, and a way to publish anyway. A
 * new category is often a typo of one the site has, so the ones it has are
 * listed to compare.
 */
function confirmCategories(context: Context, file: TFile, host: string, unknown: string[], known: string[]): Promise<boolean> {
	const one = unknown.length === 1;
	return confirm(
		context.app,
		one ? 'A new category' : 'New categories',
		(el) => {
			el.createEl('p', {
				text: `${host} has no ${one ? 'category' : 'categories'} ${listed(unknown)} yet. If your site takes new categories, publishing ${file.basename} adds ${one ? 'it' : 'them'}.`,
			});
			el.createEl('p', { text: known.length > 0 ? `In case it's a typo, these are the ones it has: ${listed(known)}.` : 'It has no categories yet.' });
		},
		'Publish',
	);
}

/** An update that changes nothing the site shows, except perhaps `pictures` images it can't compare, and a way to send it anyway. */
function confirmUnchanged(context: Context, file: TFile, pictures: number): Promise<boolean> {
	return confirm(
		context.app,
		`${file.basename} hasn't changed`,
		(el) =>
			el.createEl('p', {
				text: `As far as In the Open can tell, your site already has it just as it is in the note. ${pictures === 1 ? "One of its pictures wasn't" : "Some of its pictures weren't"} sent from this computer, so it can't tell whether ${pictures === 1 ? 'it' : 'they'} changed. If you changed one, send it anyway.`,
			}),
		'Send anyway',
	);
}

/** Whether an update is a correction (0) or a real change (1), which the post says it was updated after, or null when you don't say. */
function askWhatKind(context: Context, file: TFile, existing: string, changed: string[] | null): Promise<number | null> {
	return choose(
		context.app,
		`Update ${file.basename}?`,
		(el) => {
			el.createEl('p', {
				text: updateSummary(existing, changed),
			});
			el.createEl('p', { text: "Is this a real change, or a small correction such as a typo? After a real change, the post says it was updated. After a correction, it doesn't." });
		},
		['Just a correction', 'A real change'],
	);
}

/**
 * The links that will be words on the site, and a way to publish anyway: the
 * notes without a post here, and the citations about to be lost, as the core's
 * `lostDialog` words them, or null when there are none.
 */
function confirmMissing(context: Context, lost: LostDialog | null, notPosted: { words: string; note: string }[], count: number): Promise<boolean> {
	const said = (el: HTMLElement, parts: Said[]) => {
		for (const part of parts) {
			if (typeof part === 'string') el.appendText(part);
			else el.createEl('code', { text: part.code });
		}
	};
	return confirm(
		context.app,
		count === 1 ? 'A link will be plain text on your site' : `${count} links will be plain text on your site`,
		(el) => {
			if (notPosted.length > 0) {
				el.createEl('p', { text: "These link to notes you haven't published, or only sent as a draft. Your post will show their words, without a link:" });
				const ul = el.createEl('ul');
				for (const { words, note } of notPosted) {
					const li = ul.createEl('li');
					li.createEl('code', { text: words });
					if (words !== note) li.appendText(`, which links to ${note}`);
				}
				el.createEl('p', { text: 'When you publish one of those notes, In the Open offers to update this post, so its link goes there.' });
			}
			for (const section of lost?.sections ?? []) {
				el.createEl('p', { text: section.says });
				const ul = el.createEl('ul');
				for (const item of section.items) said(ul.createEl('li'), item);
				el.createEl('p', { text: section.why });
			}
		},
		lost?.button ?? 'Publish anyway',
	);
}

function confirmUnshown(context: Context, unshown: Unshown[]): Promise<boolean> {
	return confirm(
		context.app,
		"Your site won't show everything as Obsidian does",
		(el) => {
			for (const { kind, written } of unshown) {
				el.createEl('p', { text: UNSHOWN[kind] });
				const { items, more } = unshownList(written);
				const ul = el.createEl('ul');
				for (const item of items) ul.createEl('li').createEl('code', { text: item });
				if (more > 0) ul.createEl('li', { text: `and ${more} more` });
			}
			el.createEl('p', { text: 'In the Open says this only the first time you send a note.' });
		},
		'Publish anyway',
	);
}
