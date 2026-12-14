// A post: what it takes from the note, pandoc's arguments for it, the links
// it can't make, and what comes back, through a real pandoc where there is one.
import { execFileSync } from 'child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterAll, describe, expect, it } from 'vitest';
import { linkPosts, readingArgs, wikilinks } from 'obsidian-citation-core';
import { ownNote, postArgs, postLinks, postMetadata, postProperties, readReferences, unpublished } from '../src/core/post';
import { PublishError } from '../src/core/micropub';

describe('a post, in pandoc\'s terms', () => {
	it('takes only the properties a post has, so the rest of the frontmatter stays in the vault', () => {
		expect(postProperties({ summary: ' Why. ', categories: ['tech', ' ', 3, 'garden'], slug: 'quiet', tags: ['secret'] })).toEqual({ summary: 'Why.', categories: ['tech', 'garden'], slug: 'quiet' });
		expect(postProperties({ categories: 'tech' })).toEqual({ summary: null, categories: ['tech'], slug: null });
		expect(postProperties(null)).toEqual({ summary: null, categories: [], slug: null });
	});

	it('gives pandoc the title and language, and a heading for the references only as HTML', () => {
		const frontmatter = { title: 'T', lang: 'nl', author: 'A', tags: ['secret'] };
		expect(postMetadata(frontmatter, null, 'n', false, 'markdown')).toEqual({ title: 'T', lang: 'nl' });
		expect(postMetadata(frontmatter, null, 'n', false, 'html')).toEqual({ title: 'T', lang: 'nl', 'reference-section-title': 'References' });
		expect(postMetadata(null, 'Heading', 'n', true, 'html')['reference-section-title']).toBe('Bibliography');
	});

	it('reads the note exactly as an export does, so a note reads the same on a site', () => {
		for (const hardLineBreaks of [false, true]) {
			const shared = { obsidian: 'o.lua', filter: 'f.lua', afterCiteproc: 'a.lua', metadata: 'm.json', bibliography: 'l.bib', csl: null, resourcePath: '.', hardLineBreaks, output: 'out' };
			const post = postArgs('html', { ...shared, postReferences: 'p.lua', references: 'r.json' });
			const reading = readingArgs(shared);
			expect(post.slice(0, reading.length)).toEqual(reading);
		}
	});

	it('runs the references filter after citeproc and before the paths are cleared, as Markdown only', () => {
		const run = { obsidian: 'o.lua', filter: 'f.lua', postReferences: 'p.lua', afterCiteproc: 'a.lua', metadata: 'm.json', bibliography: 'l.bib', csl: null, resourcePath: '.', hardLineBreaks: false, references: 'r.json', output: 'out' };
		// Pandoc runs the filters, and citeproc among them, in the order they're given.
		const filters = (args: string[]) => args.filter((arg) => arg === '--citeproc' || arg.startsWith('--lua-filter='));
		const markdown = postArgs('markdown', run);
		expect(filters(markdown)).toEqual(['--lua-filter=o.lua', '--lua-filter=f.lua', '--citeproc', '--lua-filter=p.lua', '--lua-filter=a.lua']);
		expect(filters(postArgs('html', run))).toEqual(['--lua-filter=o.lua', '--lua-filter=f.lua', '--citeproc', '--lua-filter=a.lua']);
		expect(markdown.some((arg) => arg.startsWith('--csl'))).toBe(false);
		expect(postArgs('markdown', { ...run, csl: 's.csl' })).toContain('--csl=s.csl');
		expect(postArgs('html', { ...run, csl: 's.csl' })).toContain('--csl=s.csl');
		expect(markdown).toContain('--to=gfm-raw_html');
		expect(markdown[0]).toMatch(/-implicit_figures-raw_tex$/);
		expect(markdown).toContain('--metadata=references-out=r.json');
		const html = postArgs('html', run);
		expect(html).toContain('--to=html');
		expect(html).not.toContain('--lua-filter=p.lua');
		expect(html).not.toContain('--metadata=link-citations=true');
	});

	it('reads the references the filter wrote, and refuses what it did not', () => {
		expect(readReferences('[{"key":"a","text":"A.","url":"https://x"},{"key":"b","text":"B."}]')).toEqual([
			{ key: 'a', text: 'A.', url: 'https://x' },
			{ key: 'b', text: 'B.', url: null },
		]);
		expect(() => readReferences('{}')).toThrow(PublishError);
		expect(() => readReferences('[{"text":"A."}]')).toThrow(PublishError);
	});
});

describe('postLinks', () => {
	it('links a note with a post to it, and leaves a paper a citation though it has a post too', () => {
		const posts: Record<string, string> = { 'My idea': 'https://bw20.nl/log/my-idea/', 'Marsh (2024)': 'https://bw20.nl/log/marsh/' };
		const linkOf = (linkpath: string) => (linkpath === 'Marsh (2024)' ? { kind: 'paper' as const, key: 'marsh2024' } : { kind: 'note' as const });
		const linked = linkPosts('See [[My idea|this idea]] and [[Marsh (2024)]].', postLinks(linkOf, (linkpath) => posts[linkpath] ?? null));
		expect(linked).toBe('See [this idea](<https://bw20.nl/log/my-idea/>) and [[Marsh (2024)]].');
	});
});

describe('unpublished', () => {
	// Notes of your own, as the vault and the check say: Draft has no post, My idea has one.
	const notes = new Set(['Draft', 'My idea']);
	const posts: Record<string, string> = { 'My idea': 'https://bw20.nl/log/my-idea/' };
	const listed = (markdown: string) => unpublished(wikilinks(markdown), (linkpath) => notes.has(linkpath), (linkpath) => posts[linkpath] ?? null);

	it('lists the notes a post links to that have no post, by the words it shows, each once', () => {
		expect(listed('[[Draft]], [[Draft|again]], [[Draft#Why]], [[Draft| again ]], [[My idea]], [[Marsh (2024)]], [[paper.pdf]], [[Nowhere]].')).toEqual([
			{ words: 'Draft', note: 'Draft' },
			{ words: 'again', note: 'Draft' },
		]);
	});

	it('lists no link within the note', () => {
		expect(listed('[[#Method]] and [[#Method|the method]]')).toEqual([]);
	});
});

describe('ownNote', () => {
	// The check reported each of these as words; only Draft is a note of your own.
	const lost = [{ target: 'Draft' }, { target: 'Marsh (2024)' }, { target: 'paper.pdf' }, { target: 'Nowhere' }];
	const linkOf = (linkpath: string) => (linkpath === 'Marsh (2024)' ? { kind: 'paper' as const, key: 'marsh2024' } : linkpath === 'Nowhere' ? null : { kind: 'note' as const });
	const paths: Record<string, string> = { Draft: 'Draft.md', 'My idea': 'My idea.md', 'Marsh (2024)': 'Marsh (2024).md', 'paper.pdf': 'paper.pdf' };
	const isNote = ownNote(lost, linkOf, (linkpath) => paths[linkpath] ?? null);

	it('is a note the check reported as words, and a Markdown file', () => {
		expect(isNote('Draft')).toBe(true);
	});

	it("isn't a note the check didn't report, a paper, a file of another kind or a link to nothing", () => {
		expect(isNote('My idea')).toBe(false);
		expect(isNote('Marsh (2024)')).toBe(false);
		expect(isNote('paper.pdf')).toBe(false);
		expect(isNote('Nowhere')).toBe(false);
	});
});

function installed(program = 'pandoc'): boolean {
	try {
		execFileSync(program, ['--version']);
		return true;
	} catch {
		return false;
	}
}

// The core's filters, from its package, and In the Open's own.
const core = join(process.cwd(), 'node_modules', 'obsidian-citation-core', 'pandoc');
const obsidian = join(core, 'obsidian.lua');
const filter = join(core, 'wikilink-citations.lua');
const afterCiteproc = join(core, 'after-citeproc.lua');
const postReferences = join(process.cwd(), 'pandoc', 'post-references.lua');
const dir = mkdtempSync(join(tmpdir(), 'in-the-open-test-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const metadata = join(dir, 'metadata.json');
writeFileSync(metadata, '{}');


/** A note's body, as a post, with In the Open's arguments: the text, and the references apart. */
function post(format: 'markdown' | 'html', input: string): { text: string; references: string | null } {
	const output = join(dir, `post.${format}`);
	const references = join(dir, 'references.json');
	rmSync(references, { force: true });
	const withDoi = join(dir, 'doi.bib');
	writeFileSync(withDoi, '@book{a,\n  author = {A, Ann},\n  title = {First Things},\n  publisher = {Brill},\n  year = {2024},\n  doi = {10.1163/example}\n}\n@article{b,\n  author = {B, Bob},\n  title = {Second},\n  journal = {Notes},\n  year = {2025},\n  url = {https://example.org/b}\n}\n@article{c,\n  author = {C, Cy},\n  title = {Third},\n  year = {2023}\n}\n');
	const run = { obsidian, filter, postReferences, afterCiteproc, metadata, bibliography: withDoi, csl: null, hardLineBreaks: false, resourcePath: dir, references, output };
	execFileSync('pandoc', postArgs(format, run), { input });
	let written: string | null = null;
	try {
		written = readFileSync(references, 'utf8');
	} catch {
		written = null;
	}
	return { text: readFileSync(output, 'utf8'), references: written };
}

describe.skipIf(!installed())('a post', () => {
	const note = 'As [[a#p. 12]] and [[b]] say, not [[c]] [^1].\n\n# A section\n\n[^1]: A note.\n';

	it('as Markdown, links each citation to its entry, and takes the entries out, in order', () => {
		const { text, references } = post('markdown', note);
		expect(text).toContain('As ([A 2024, 12](#ref-a)) and ([B 2025](#ref-b)) say, not ([C 2023](#ref-c))');
		expect(text).toContain('## A section');
		expect(text).toContain('[^1]: A note.');
		expect(text).not.toContain('First Things');
		expect(readReferences(references ?? '')).toEqual([
			{ key: 'a', text: 'A, Ann. 2024. *First Things*. Brill. <https://doi.org/10.1163/example>.', url: 'https://doi.org/10.1163/example' },
			{ key: 'b', text: 'B, Bob. 2025. “Second.” *Notes*. <https://example.org/b>.', url: 'https://example.org/b' },
			{ key: 'c', text: 'C, Cy. 2023. *Third*.', url: null },
		]);
	});

	it('shows an image alone in its paragraph without its alt text as a caption, as Obsidian does', () => {
		const image = 'Before.\n\n![A raised bed](<https://bw20.nl/media/bed.png>)\n\nAfter.\n';
		expect(post('markdown', image).text).toBe('Before.\n\n![A raised bed](https://bw20.nl/media/bed.png)\n\nAfter.\n');
		const html = post('html', image).text;
		expect(html).toContain('<img src="https://bw20.nl/media/bed.png" alt="A raised bed" />');
		expect(html).not.toContain('figcaption');
	});

	it('makes an image with an italic line under it a figure: in HTML with its caption, in Markdown as the image and its caption in italics', () => {
		const figure = 'Before.\n\n![Wooden bed](<https://bw20.nl/media/bed.png>)\n*A raised bed in March.*\n\nAfter.\n';
		expect(post('markdown', figure).text).toBe('Before.\n\n![Wooden bed](https://bw20.nl/media/bed.png)\n\n*A raised bed in March.*\n\nAfter.\n');
		expect(post('html', figure).text).toContain('<figure>\n<img src="https://bw20.nl/media/bed.png" alt="Wooden bed" />\n<figcaption>A raised bed in March.</figcaption>\n</figure>');
	});

	it('shows math as written, in code, and math on its own as a code block', () => {
		const math = 'Inline $E=mc^2$, and $$x$$ in a sentence.\n\n$$\n\\int_0^1 x\\,dx\n$$\n';
		expect(post('markdown', math).text).toBe('Inline `$E=mc^2$`, and `$$x$$` in a sentence.\n\n    $$\\int_0^1 x\\,dx$$\n');
		const html = post('html', math).text;
		expect(html).toContain('<p>Inline <code>$E=mc^2$</code>, and <code>$$x$$</code> in a sentence.</p>\n<pre><code>$$\\int_0^1 x\\,dx$$</code></pre>');
	});

	it('as Markdown without citations, has none to take out', () => {
		const { text, references } = post('markdown', 'Just words.\n');
		expect(text).toBe('Just words.\n');
		expect(readReferences(references ?? '')).toEqual([]);
	});

	it('as HTML, is finished: citations as words, the reference list at the end, headed', () => {
		writeFileSync(metadata, JSON.stringify({ 'reference-section-title': 'References' }));
		try {
			const { text, references } = post('html', note);
			expect(text).toContain('As <span class="citation" data-cites="a">(A 2024, 12)</span> and');
			expect(text).not.toContain('href="#ref-a"');
			expect(text).toMatch(/<h2[^>]*>A section<\/h2>/);
			expect(text).toMatch(/<h2[^>]*>References<\/h2>/);
			expect(text).toContain('<em>First Things</em>');
			expect(references).toBeNull();
		} finally {
			writeFileSync(metadata, '{}');
		}
	});
});
