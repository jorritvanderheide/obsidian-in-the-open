// New post: a note made from the post template, marked as a post, so its
// title bar offers to publish it.
import { normalizePath } from 'obsidian';
import { PublishError } from '../core/micropub';
import { STATUS_PROPERTY } from '../core/status';
import { SETTINGS_TAB } from '../core/settings';
import { fill, hidden, noteName, pathsTo, POST_TEMPLATE, templateRefusal } from '../core/template';
import { ask } from '../ui/prompt';
import { parses } from './publish';
import type { Context } from '../context';

export async function newPost(context: Context): Promise<void> {
	const { app } = context;
	const title = await ask(app, { title: 'New post', placeholder: 'Its title', cta: 'Create' });
	if (title === null) return;
	const name = noteName(title);
	if (name === '') throw new PublishError("A post's title needs at least one letter or digit, because it becomes the note's name.");

	const folder = app.fileManager.getNewFileParent(app.workspace.getActiveFile()?.path ?? '');
	const path = normalizePath(`${folder.path}/${name}.md`);
	// Asked of the disk too, which on macOS and Windows has a note written with other capitals.
	if (app.vault.getAbstractFileByPath(path) || (await app.vault.adapter.exists(path))) throw new PublishError(`There's already a note at ${path}. Give the post another title.`);

	const { text, at } = await template(context);
	// Checked before the note is made, since it's marked as a post in its properties.
	const refused = templateRefusal(text, title, at, parses);
	if (refused !== null) throw new PublishError(refused);
	const body = fill(text, { title });
	// With a frontmatter block, even an empty one: processFrontMatter decides
	// what to replace from the metadata cache, which hasn't seen a file this
	// new, and on a file without a block it can eat the first lines.
	const file = await app.vault.create(path, body.startsWith('---\n') ? body : `---\n---\n${body}`);
	await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
		frontmatter[STATUS_PROPERTY] = 'unpublished';
	});
	await app.workspace.getLeaf(false).openFile(file);
}

/**
 * The template's text and where it is, seeded from the built-in copy when it
 * isn't there. Seeded on use rather than on load, so the plugin writes nothing
 * into a vault that hasn't asked for anything.
 */
async function template(context: Context): Promise<{ text: string; at: string }> {
	const { app, settings } = context;
	const folder = normalizePath(settings.templateFolder);
	const path = normalizePath(`${folder}/${POST_TEMPLATE.file}`);
	const existing = app.vault.getFileByPath(path);
	if (existing) return { text: await app.vault.cachedRead(existing), at: path };
	// Nothing is written where Obsidian wouldn't list it by the name it was
	// given: a folder it hides, or, on a disk that ignores capitals, one that
	// is there already with other capitals, where a new folder or a new
	// template would land in it.
	const notShown = (at: string) =>
		new PublishError(`Obsidian doesn't show the template folder as it's written under ${SETTINGS_TAB} → Template folder, so New post can't use it. Set it to a folder as Obsidian's file list shows it, with the same capitals (${at}).`);
	if (hidden(folder)) throw notShown(folder);
	const elsewhere = await unlisted(context, path);
	if (elsewhere === path) {
		throw new PublishError(`The post template in the template folder is named with other capitals than ${POST_TEMPLATE.file}, so New post can't use it. Rename it to ${POST_TEMPLATE.file} in Obsidian (${path}).`);
	}
	if (elsewhere !== null) throw notShown(elsewhere);
	if (!app.vault.getFolderByPath(folder)) await app.vault.createFolder(folder);
	return { text: await app.vault.cachedRead(await app.vault.create(path, POST_TEMPLATE.content)), at: path };
}

/**
 * The first of `path` and the folders it's in, outermost first, that is on the
 * disk and that Obsidian doesn't list by that name, or null when there's
 * none. On macOS and Windows the disk ignores capitals, so a `templates`
 * folder is there for `Templates` too.
 */
async function unlisted(context: Context, path: string): Promise<string | null> {
	const { app } = context;
	for (const each of pathsTo(path)) {
		if (app.vault.getAbstractFileByPath(each)) continue;
		return (await app.vault.adapter.exists(each)) ? each : null;
	}
	return null;
}
