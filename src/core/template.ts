// The post template the plugin ships, and what New post fills in. The file
// in the template folder wins when it is there, and is written from here when
// it isn't: edits to it stick, and a deleted one comes back. Content only, so
// the tests can read it; the seeding is in commands/new-post.ts.
import { splitFrontmatter } from 'obsidian-citation-core';

/**
 * A post's properties, ready to fill in, and its title as its heading.
 * `summary` is the sentence a site shows under the title, and `categories`
 * are the site's, such as its threads.
 */
export const POST_TEMPLATE = {
	file: 'Post.md',
	content: `---
summary:
categories: []
---

# {{title}}

`,
};

/** The template with each `{{name}}` it knows filled in. Case and spaces inside the braces don't matter, and one it doesn't know stays, so a typo shows. */
export function fill(template: string, values: Record<string, string>): string {
	return template.replace(/\{\{\s*([A-Za-z_]+)\s*\}\}/g, (whole, name: string) => values[name.toLowerCase()] ?? whole);
}

/** A note's file name for a title: without the characters a file name or a link can't have. */
export function noteName(title: string): string {
	return title
		.replace(/[\\/:*?"<>|#^[\]]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Why New post can't make a note from `template`, at `path`, filled in with
 * `title`, or null when it can. The new note is marked as a post in its
 * properties, which Obsidian can only do when they're valid YAML, as
 * `parses` says. A template that is fine can still break on a title, like
 * one with a colon, filled in where the YAML needs quotes.
 */
export function templateRefusal(template: string, title: string, path: string, parses: (yaml: string) => boolean): string | null {
	const ok = (text: string) => {
		const { yaml } = splitFrontmatter(text);
		return yaml === null || parses(yaml);
	};
	if (!ok(template)) {
		return `The properties of the post template have a mistake in them, so In the Open can't make a post from it. Open the template in source mode, where Obsidian shows what's wrong (${path}).`;
	}
	if (!ok(fill(template, { title }))) {
		return `The title "${title}" doesn't fit in the properties of the post template as {{title}} stands there. Put quotes around {{title}} in the template's properties, then try again (${path}).`;
	}
	return null;
}

/**
 * The one of `paths` that is `path` written with other capitals, or null when
 * none is. On a disk that ignores capitals, the template folder set as
 * `templates` is the `Templates` Obsidian lists, and has to be used by that
 * name.
 */
export function otherCapitals(paths: string[], path: string): string | null {
	const lower = path.toLowerCase();
	return paths.find((each) => each.toLowerCase() === lower) ?? null;
}
