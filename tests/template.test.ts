import { describe, expect, it } from 'vitest';
import { fill, hidden, noteName, pathsTo, POST_TEMPLATE, templateRefusal } from '../src/core/template';

describe('the post template', () => {
	it('fills in the title, and leaves a placeholder it does not know', () => {
		expect(fill('# {{ Title }} {{date}}', { title: 'Quiet' })).toBe('# Quiet {{date}}');
		expect(fill(POST_TEMPLATE.content, { title: 'Quiet' })).toContain('# Quiet\n');
	});

	it('starts with the properties a post needs', () => {
		expect(POST_TEMPLATE.content.startsWith('---\nsummary:\ncategories: []\n---\n')).toBe(true);
	});

	it('names a note without the characters a file or a link cannot have', () => {
		expect(noteName('NixOS: a quiet revolution?')).toBe('NixOS a quiet revolution');
		expect(noteName(' [[x]] ')).toBe('x');
	});
});

describe('templateRefusal', () => {
	// YAML's rules for the values these tests use, since no YAML parser is a
	// dependency here: a value that starts with { or [ is a collection, which
	// has to close at its end; one in quotes has to close at its end, with no
	// lone quote of its kind inside ('' is one ' in single quotes); and a plain
	// one can't hold ": ". The yaml and js-yaml packages agree on every case.
	const parses = (yaml: string) =>
		yaml
			.split('\n')
			.filter((line) => line.trim() !== '')
			.every((line) => {
				const value = /^[\w-]+:\s*(.*)$/.exec(line)?.[1];
				if (value === undefined) return false;
				if (/^[[{]/.test(value)) return /^(\[[^\]]*\]|\{[^}]*\})$/.test(value);
				if (value.startsWith('"')) return /^"[^"]*"$/.test(value);
				if (value.startsWith("'")) return /^'([^']|'')*'$/.test(value);
				return !value.includes(': ');
			});
	const path = 'Templates/In the Open/Post.md';
	const fits = (advice: string, title: string) =>
		`The title "${title}" doesn't fit in the properties of the post template where {{title}} is filled in. ${advice}, then try again (Templates/In the Open/Post.md).`;

	it('makes a post from the template it ships, whatever the title', () => {
		expect(templateRefusal(POST_TEMPLATE.content, 'NixOS: a quiet revolution?', path, parses)).toBeNull();
		expect(templateRefusal('# {{title}}\n', 'Quiet', path, parses)).toBeNull();
	});

	it('reads the template once the title is in it', () => {
		// Not YAML as it is written, and YAML once the title is filled in.
		expect(parses('title: {{title}} - notes\n')).toBe(false);
		expect(templateRefusal('---\ntitle: {{title}} - notes\n---\n', 'Quiet', path, parses)).toBeNull();
	});

	it('says when the template itself has a mistake in its properties', () => {
		expect(templateRefusal('---\ncategories: [\n---\n# {{title}}\n', 'Quiet', path, parses)).toBe(
			"The properties of the post template have a mistake in them, so In the Open can't make a post from it. Open the template in source mode, where Obsidian shows what's wrong (Templates/In the Open/Post.md).",
		);
	});

	it('says when the title breaks the properties it is filled into, with advice for how it is quoted', () => {
		expect(templateRefusal('---\ntitle: {{title}}\n---\n', 'Quiet', path, parses)).toBeNull();
		expect(templateRefusal('---\ntitle: {{title}}\n---\n', 'NixOS: a quiet revolution', path, parses)).toBe(
			fits(`Put quotes around {{title}} in the template's properties, as "{{title}}"`, 'NixOS: a quiet revolution'),
		);
		expect(templateRefusal('---\ntitle: "{{title}}"\n---\n', 'The "quiet" one', path, parses)).toBe(
			fits("Put {{title}} in single quotes in the template's properties instead, as '{{title}}'", 'The "quiet" one'),
		);
		expect(templateRefusal("---\ntitle: '{{title}}'\n---\n", "Quiet's notes", path, parses)).toBe(
			fits(`Put {{title}} in double quotes in the template's properties instead, as "{{title}}"`, "Quiet's notes"),
		);
	});
});

describe('pathsTo', () => {
	it('gives the folders a path is in, outermost first, and the path', () => {
		expect(pathsTo('Templates/In the Open/Post.md')).toEqual(['Templates', 'Templates/In the Open', 'Templates/In the Open/Post.md']);
		expect(pathsTo('Post.md')).toEqual(['Post.md']);
	});
});

describe('hidden', () => {
	it('knows a path Obsidian leaves out, by a name that starts with a dot', () => {
		expect(hidden('.templates/Post.md')).toBe(true);
		expect(hidden('Notes/.drafts')).toBe(true);
		expect(hidden('Templates/In the Open/Post.md')).toBe(false);
		expect(hidden('Templates/v1.2/Post.md')).toBe(false);
	});
});
