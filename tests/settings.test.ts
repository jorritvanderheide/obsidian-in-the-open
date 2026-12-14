import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, notBibFile, SETTINGS_VERSION } from '../src/core/settings';

describe('loadSettings', () => {
	it('starts from the defaults', () => {
		expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
	});

	it('trims, drops the site\'s trailing slash, and drops keys it doesn\'t know', () => {
		const settings = loadSettings({ site: ' https://bw20.nl/ ', token: ' blog ', pandocPath: '', csl: ' apa ', old: 1, version: 0 });
		expect(settings).toEqual({ ...DEFAULT_SETTINGS, version: SETTINGS_VERSION, site: 'https://bw20.nl', token: 'blog', csl: 'apa' });
	});

	it('reads a value of the wrong type as its default', () => {
		expect(loadSettings({ site: 3, bibliography: false })).toEqual(DEFAULT_SETTINGS);
	});
});

describe('the style list\'s Another .csl file…', () => {
	it('never loads as a style, which would leave nothing to pick again', () => {
		expect(loadSettings({ csl: '<another .csl file>' }).csl).toBe('');
		expect(loadSettings({ csl: '/home/a/styles/journal.csl' }).csl).toBe('/home/a/styles/journal.csl');
	});
});

describe('notBibFile', () => {
	it('says what In the Open reads, and points the setting, or "it", at the export', () => {
		expect(notBibFile('library.json', 'Settings → In the Open → Bibliography')).toBe(
			"In the Open reads a .bib file, and library.json isn't one, so no link would become a citation. Point Settings → In the Open → Bibliography at Better BibTeX's .bib export.",
		);
		expect(notBibFile('library.json', 'it')).toBe("In the Open reads a .bib file, and library.json isn't one, so no link would become a citation. Point it at Better BibTeX's .bib export.");
	});
});
