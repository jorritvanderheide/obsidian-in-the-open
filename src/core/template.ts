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
 * `parses` says. Only the filled-in template is read: `title: {{title}} -
 * notes` is YAML only once the title is in it. When that fails, a plain word
 * in place of the title tells a broken template from a title, like one with
 * a colon, filled in where the YAML needs quotes.
 */
export function templateRefusal(template: string, title: string, path: string, parses: (yaml: string) => boolean): string | null {
	const ok = (text: string) => {
		const { yaml } = splitFrontmatter(text);
		return yaml === null || parses(yaml);
	};
	if (ok(fill(template, { title }))) return null;
	if (!ok(fill(template, { title: 'x' }))) {
		return `The properties of the post template have a mistake in them, so In the Open can't make a post from it. Open the template in source mode, where Obsidian shows what's wrong (${path}).`;
	}
	// In double quotes, a title breaks on a " in it, and in single ones on a '.
	const quoted = /(["'])\{\{\s*title\s*\}\}\1/i.exec(splitFrontmatter(template).yaml ?? '')?.[1];
	const advice =
		quoted === '"'
			? "Put {{title}} in single quotes in the template's properties instead, as '{{title}}'"
			: quoted === "'"
				? `Put {{title}} in double quotes in the template's properties instead, as "{{title}}"`
				: `Put quotes around {{title}} in the template's properties, as "{{title}}"`;
	return `The title "${title}" doesn't fit in the properties of the post template where {{title}} is filled in. ${advice}, then try again (${path}).`;
}

/**
 * `path` and the folders it's in, outermost first: for `Templates/In the
 * Open/Post.md`, `Templates`, `Templates/In the Open` and the file.
 */
export function pathsTo(path: string): string[] {
	const parts = path.split('/').filter((part) => part !== '');
	return parts.map((_, at) => parts.slice(0, at + 1).join('/'));
}

/** Whether `path` is in a folder Obsidian leaves out of the vault, or is one: a name that starts with a dot. */
export function hidden(path: string): boolean {
	return path.split('/').some((part) => part.startsWith('.'));
}
