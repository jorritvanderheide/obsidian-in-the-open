// A post for a website, sent over Micropub: the same note the core reads for
// every plugin, made into a post. What a post takes from the note, its
// metadata, pandoc's arguments for it, and what comes back.
import { citingArgs, linkpathOf, readingArgs, type LinkKind, type Reading } from 'obsidian-citation-core';
import { PublishError, type Reference } from './micropub';

/** A note's properties as a record, or none for what isn't one. */
const propertiesOf = (frontmatter: unknown): Record<string, unknown> => (frontmatter !== null && typeof frontmatter === 'object' ? (frontmatter as Record<string, unknown>) : {});

/** A property's value as text, trimmed, or null when it's empty or isn't text. */
const textOf = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);

/**
 * What a post is sent as. Markdown to a site that takes the references
 * extension, with the reference list apart; HTML, finished, to any other,
 * with the reference list at its end.
 */
export type Format = 'markdown' | 'html';

export interface PostProperties {
	summary: string | null;
	categories: string[];
	slug: string | null;
}

/**
 * The note's properties a post takes, `summary`, `categories` and `slug`: what
 * the site shows about it besides its text. Anything else in the frontmatter
 * stays in the vault.
 */
export function postProperties(frontmatter: unknown): PostProperties {
	const properties = propertiesOf(frontmatter);
	const categories = properties.categories;
	return {
		summary: textOf(properties.summary),
		categories: (Array.isArray(categories) ? categories : typeof categories === 'string' ? [categories] : [])
			.filter((each): each is string => typeof each === 'string' && each.trim() !== '')
			.map((each) => each.trim()),
		slug: textOf(properties.slug),
	};
}

/**
 * A post's metadata for pandoc, for `prepare`: its title, the leading H1, then
 * a `title` property, then the note's name, and the language, which citeproc
 * writes the references in. No other property leaves. As HTML, the heading
 * of the reference list at its end too; as Markdown there is no list in the
 * text to head, as the site gets it apart.
 */
export function postMetadata(frontmatter: unknown, heading: string | null, name: string, noteStyle: boolean, post: Format): Record<string, unknown> {
	const properties = propertiesOf(frontmatter);
	const metadata: Record<string, unknown> = { title: heading ?? (textOf(properties.title) ?? name) };
	if (properties.lang !== undefined && properties.lang !== null) metadata.lang = properties.lang;
	if (post === 'html') {
		const heading = properties['reference-section-title'];
		metadata['reference-section-title'] = heading !== undefined && heading !== null ? heading : noteStyle ? 'Bibliography' : 'References';
	}
	return metadata;
}

export interface PostRun extends Reading {
	/** The filter that takes the reference list out of a Markdown post, on disk. */
	postReferences: string;
	/** The filter that clears the bibliography's and the style's paths after citeproc, on disk. */
	afterCiteproc: string;
	/** A `.csl` file, or null for pandoc's built-in style. */
	csl: string | null;
	/** Where the Markdown post's references go, as JSON, for `readReferences`. */
	references: string;
	output: string;
}

/**
 * Pandoc's arguments for a post. The note is read as every plugin reads it
 * (the core's `readingArgs`), and its citations are formatted as every
 * plugin formats them (`citingArgs`); then:
 *
 * - Every heading a level down, as in Markdown export: the site shows the
 *   title as the page's one level 1 heading, and the post's start at 2.
 * - Markdown is GitHub's, which has footnotes, tables and strikethrough, and
 *   no raw HTML: a site that takes Markdown renders it its own way. Each
 *   citation links to its entry, `#ref-<key>`, and `post-references.lua`
 *   takes the entries out, into `references`, after citeproc and before
 *   `after-citeproc.lua` clears the bibliography it reads their DOIs from.
 * - HTML is finished for any site: citations as words, the reference list at
 *   the end, headed.
 * - Neither wraps lines: a site reflows the text itself.
 */
export function postArgs(post: Format, run: PostRun): string[] {
	const args = readingArgs(run);
	args.push('--shift-heading-level-by=1', '--wrap=none');
	if (post === 'markdown') {
		args.push('--to=gfm-raw_html', '--metadata=link-citations=true', `--metadata=references-out=${run.references}`);
		args.push(...citingArgs({ afterCiteproc: run.afterCiteproc, csl: run.csl, between: [run.postReferences] }));
	} else {
		args.push('--to=html', ...citingArgs({ afterCiteproc: run.afterCiteproc, csl: run.csl }));
	}
	args.push(`--output=${run.output}`);
	return args;
}

/** What to say when the file `post-references.lua` wrote isn't a list of references. */
const MALFORMED = "The reference list from pandoc isn't in the shape it should be. This is a bug. Please open an issue.";

/** The references `post-references.lua` wrote, in the order of the reference list. */
export function readReferences(json: string): Reference[] {
	const entries: unknown = JSON.parse(json);
	if (!Array.isArray(entries)) throw new PublishError(MALFORMED);
	return entries.map((entry: unknown) => {
		const { key, text, url } = (entry ?? {}) as Record<string, unknown>;
		if (typeof key !== 'string' || typeof text !== 'string') throw new PublishError(MALFORMED);
		return { key, text, url: typeof url === 'string' ? url : null };
	});
}

/**
 * The links of a post to notes of your own without a post, which go out as
 * their words: not a paper, which is a citation, and not a file, such as a
 * PDF, which is no note. Each one by the words the post shows and the note it
 * links to, once, in the order of the note. `links` are the core's
 * `wikilinks` of what `prepare` made, `isNote` says a linkpath is a note of
 * your own, and `postOf` gives a note's post on this site, or null.
 */
export function unpublished(
	links: { words: string; target: string }[],
	isNote: (linkpath: string) => boolean,
	postOf: (linkpath: string) => string | null,
): { words: string; note: string }[] {
	const found: { words: string; note: string }[] = [];
	for (const { words, target } of links) {
		const linkpath = linkpathOf(target).trim();
		if (linkpath === '' || !isNote(linkpath) || postOf(linkpath) !== null) continue;
		if (!found.some((link) => link.words === words && link.note === linkpath)) found.push({ words, note: linkpath });
	}
	return found;
}

/**
 * Whether a linkpath is a note of your own, for `unpublished`: the check
 * reported it going out as words (`lost`, the filter's report), `prepare` read
 * it as a note (`linkOf`), and it is a Markdown file in the vault (`pathOf`
 * gives its path, or null).
 */
export function ownNote(lost: { target: string }[], linkOf: (linkpath: string) => LinkKind, pathOf: (linkpath: string) => string | null): (linkpath: string) => boolean {
	const words = new Set(lost.map((link) => link.target));
	return (linkpath) => words.has(linkpath) && linkOf(linkpath)?.kind === 'note' && (pathOf(linkpath)?.endsWith('.md') ?? false);
}

/**
 * The post a link goes to, for the core's `linkPosts`: a note's post on this
 * site (`postOf`), but never a paper's. A paper is cited, whatever else it is,
 * and a paper note with a post of its own would otherwise go out as a link to
 * that post, with no citation and no word before publishing. `linkOf` is
 * `prepare`'s.
 */
export function postLinks(linkOf: (linkpath: string) => LinkKind, postOf: (linkpath: string) => string | null): (linkpath: string) => string | null {
	return (linkpath) => (linkOf(linkpath)?.kind === 'paper' ? null : postOf(linkpath));
}
