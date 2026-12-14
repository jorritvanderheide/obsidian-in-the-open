import { describe, expect, it } from 'vitest';
import { fill, noteName, otherCapitals, POST_TEMPLATE, templateRefusal } from '../src/core/template';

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
	// Two of YAML's mistakes: a second "key: " on a line, and a list left open.
	const parses = (yaml: string) => yaml.split('\n').every((line) => !/:\s.*:\s/.test(line) && !/\[[^\]]*$/.test(line));
	const path = 'Templates/In the Open/Post.md';

	it('makes a post from the template it ships, whatever the title', () => {
		expect(templateRefusal(POST_TEMPLATE.content, 'NixOS: a quiet revolution?', path, parses)).toBeNull();
		expect(templateRefusal('# {{title}}\n', 'Quiet', path, parses)).toBeNull();
	});

	it('says when the template itself has a mistake in its properties', () => {
		expect(templateRefusal('---\ncategories: [\n---\n# {{title}}\n', 'Quiet', path, parses)).toBe(
			"The properties of the post template have a mistake in them, so In the Open can't make a post from it. Open the template in source mode, where Obsidian shows what's wrong (Templates/In the Open/Post.md).",
		);
	});

	it('says when the title breaks the properties it is filled into', () => {
		const template = '---\ntitle: {{title}}\n---\n';
		expect(templateRefusal(template, 'Quiet', path, parses)).toBeNull();
		expect(templateRefusal(template, 'NixOS: a quiet revolution', path, parses)).toBe(
			`The title "NixOS: a quiet revolution" doesn't fit in the properties of the post template as {{title}} stands there. Put quotes around {{title}} in the template's properties, then try again (Templates/In the Open/Post.md).`,
		);
	});
});

describe('otherCapitals', () => {
	it('finds the folder Obsidian lists for one set with other capitals', () => {
		const paths = ['Templates', 'Templates/In the Open', 'Templates/In the Open/Post.md', 'Notes'];
		expect(otherCapitals(paths, 'templates/in the open')).toBe('Templates/In the Open');
		expect(otherCapitals(paths, 'Templates/In the Open/post.md')).toBe('Templates/In the Open/Post.md');
		expect(otherCapitals(paths, 'Templates/Elsewhere')).toBeNull();
	});
});
