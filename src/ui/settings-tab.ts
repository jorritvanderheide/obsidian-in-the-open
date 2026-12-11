import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { homedir } from 'os';
import { basename, join } from 'path';
import { remote } from 'electron';
import { debounce, FileSystemAdapter, PluginSettingTab, SecretComponent, type App, type SettingDefinitionItem } from 'obsidian';
import { bibEntries, installedStyles, isBibFile, keyPropertyStatus, missingBibliography, pandocFor, settingPath, styleChoices, stylePath, type Style, ANOTHER_STYLE } from 'obsidian-citation-core';
import { secure } from '../core/micropub';
import { loadSettings, type Settings } from '../core/settings';
import type InTheOpen from '../main';

/**
 * What the tab says about the world outside the plugin, under the setting it
 * concerns, each with the space before it, or empty when there's nothing to
 * say. Worked out together (`look`), so nothing in it is older than the rest.
 */
interface Status {
	pandoc: string;
	bibliography: string;
	keyProperty: string;
	styles: Style[];
	csl: string;
}

const NOTHING: Status = { pandoc: '', bibliography: '', keyProperty: '', styles: [], csl: '' };

export class SettingsTab extends PluginSettingTab {
	private status: Status = NOTHING;
	/** The latest `refresh`, so an earlier one that finishes later doesn't show what it found. */
	private looking = 0;

	constructor(
		app: App,
		private readonly plugin: InTheOpen,
	) {
		super(app, plugin);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof Settings];
	}

	/** Write a value back through the loader, so what is stored is what it would read, and look again. */
	async setControlValue(key: string, picked: unknown): Promise<void> {
		let value = picked;
		// Another .csl file: the one you pick, or the style as it was when you cancel.
		if (key === 'csl' && value === ANOTHER_STYLE) {
			const file = await pickStyleFile();
			if (file === null) {
				this.update();
				return;
			}
			value = file;
		}
		this.plugin.settings = loadSettings({ ...this.plugin.settings, [key]: value });
		await this.plugin.saveSettings();
		this.update();
		this.refreshSoon();
	}

	/**
	 * Look at everything the tab says something about, pandoc, the bibliography,
	 * Zotero's styles and the notes' key property, and show it. When Obsidian
	 * has read the vault, after a setting changes, and when the tab closes, so
	 * it's as things are the next time it opens: opening it builds nothing. It
	 * runs pandoc, so not on every rebuild.
	 */
	async refresh(): Promise<void> {
		const run = ++this.looking;
		const status = await this.look();
		if (run !== this.looking) return;
		this.status = status;
		this.update();
	}

	/** `refresh`, once typing in a setting has stopped for a moment. */
	private readonly refreshSoon = debounce(() => void this.refresh(), 500, true);

	hide(): void {
		super.hide();
		void this.refresh();
	}

	private async look(): Promise<Status> {
		const adapter = this.app.vault.adapter;
		if (!(adapter instanceof FileSystemAdapter)) return NOTHING;
		const settings = this.plugin.settings;
		const vault = adapter.getBasePath();
		const home = homedir();
		const [pandoc, bibliography, styles] = await Promise.all([this.pandoc(settings, vault), this.bibliography(settings, vault, home), installedStyles(home)]);
		return { pandoc, bibliography, styles, keyProperty: this.keyProperty(settings.keyProperty), csl: this.csl(settings.csl, home, styles) };
	}

	/** Pandoc and its version, or what's wrong: the setting a stranger most often gets wrong. */
	private async pandoc(settings: Settings, vault: string): Promise<string> {
		try {
			const pandoc = await pandocFor(settings.pandocPath, vault, 'Settings → In the Open');
			return ` Found pandoc${pandoc.version ? ` ${pandoc.version}` : ''} at ${pandoc.executable}.${pandoc.notice ? ` ⚠ ${pandoc.notice}` : ''}`;
		} catch (error) {
			return ` ⚠ ${error instanceof Error ? error.message : String(error)}`;
		}
	}

	/** What's wrong with the bibliography, or how many works it holds, so you know it's the right one. */
	private async bibliography(settings: Settings, vault: string, home: string): Promise<string> {
		if (settings.bibliography === '') return '';
		const file = settingPath(settings.bibliography, vault, home);
		if (!isBibFile(file)) return ` ⚠ In the Open reads a .bib file, and ${basename(file)} isn't one, so no link would become a citation. Point it at Better BibTeX's .bib export.`;
		if (!existsSync(file)) return ` ⚠ ${missingBibliography(file, 'publish')}`;
		try {
			const works = bibEntries(await readFile(file, 'utf8')).length;
			return works === 0 ? ` ⚠ There's nothing to cite in ${file} yet.` : ` Found ${works} ${works === 1 ? 'work' : 'works'} in it.`;
		} catch {
			return ` ⚠ In the Open couldn't read ${file}. Check that you can open it.`;
		}
	}

	// Said without a warning sign: naming paper notes for their keys works
	// without the property, and someone who does is not doing it wrong.
	private keyProperty(property: string): string {
		if (property === '') return '';
		const status = keyPropertyStatus(this.app.vault.getMarkdownFiles().map((file) => this.app.metadataCache.getFileCache(file)?.frontmatter), property);
		return status === null ? '' : ` ${status}`;
	}

	private csl(value: string, home: string, styles: Style[]): string {
		// Said plainly: pandoc's own style is a fine answer, and needs no styles.
		const none = styles.length === 0 ? ` Zotero's styles folder, ${join(home, 'Zotero', 'styles')}, has no styles. Install a style in Zotero, or choose Another .csl file… to pick one.` : '';
		if (value === '') return none;
		const file = stylePath(value, home);
		return existsSync(file) ? '' : ` ⚠ There's no citation style at ${file}.`;
	}

	/** Worked out from the setting alone, so always as it is. */
	private siteStatus(): string {
		const site = this.plugin.settings.site;
		return site === '' || secure(site) ? '' : ` ⚠ ${site} isn't https, so In the Open won't send it anything.`;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				type: 'group',
				heading: 'Your site',
				items: [
					{
						name: 'Site',
						desc: "Your site's address, such as https://example.org. In the Open looks on its home page for where to send posts." + this.siteStatus(),
						control: { type: 'text', key: 'site', placeholder: 'https://example.org' },
					},
					{
						name: 'Token',
						desc: "The token your site gave you. Obsidian keeps it in its keychain, apart from this plugin's settings, so it stays behind when you sync or commit your vault.",
						render: (setting) => {
							setting.addComponent((el) =>
								new SecretComponent(this.app, el).setValue(this.plugin.settings.token).onChange((value) => {
									void this.setControlValue('token', value);
								}),
							);
						},
					},
				],
			},
			{
				type: 'group',
				heading: 'Pandoc',
				items: [
					{
						name: 'Pandoc',
						desc: "In the Open runs the pandoc you installed, from pandoc.org/installing. If you installed it, this can usually stay pandoc. If In the Open doesn't find it, give its full path, which also works for pandoc's zip file on a computer where you can't install programs." + this.status.pandoc,
						control: { type: 'text', key: 'pandocPath', placeholder: 'pandoc' },
					},
				],
			},
			{
				type: 'group',
				heading: 'Citations',
				items: [
					{
						name: 'Bibliography',
						desc:
							'The .bib file that Better BibTeX’s auto-export keeps up to date. A link to one of its keys, like [[marsh2024]], is published as a citation, and any other link as its words. The file can be in your vault, or outside it with a full path, like C:\\Users\\you\\Zotero\\library.bib, or one starting with ~. Leave it empty to publish without citations.' +
							this.status.bibliography,
						control: { type: 'text', key: 'bibliography', placeholder: 'Literature/library.bib' },
					},
					{
						name: 'Citation style',
						desc: 'The styles Zotero has installed, by the names Zotero shows. To add one, install it in Zotero under Settings → Cite. For a .csl file Zotero doesn’t have, choose Another .csl file… and pick it.' + this.status.csl,
						control: { type: 'dropdown', key: 'csl', options: styleChoices(this.status.styles, this.plugin.settings.csl) },
					},
					{
						name: 'Citation key property',
						desc: 'The property that holds a paper note’s citation key. A link to a note with one cites that key, whatever the note is called. When Better BibTeX changes a key, the check before you publish lists the link until the property has the new one. Paper Trail writes citekey.' + this.status.keyProperty,
						control: { type: 'text', key: 'keyProperty', placeholder: 'citekey' },
					},
				],
			},
			{
				type: 'group',
				heading: 'Posts',
				items: [
					{
						name: 'Template folder',
						desc: 'Where Post.md is, the template New post makes a note from. In the Open puts it there the first time, and after that it’s yours to edit.',
						control: { type: 'folder', key: 'templateFolder', placeholder: 'Templates/In the Open' },
					},
				],
			},
		];
	}
}

/** Whether the file dialog is open: picking from the list again then opens no second one. */
let picking = false;

/** A `.csl` file you pick in the system's file dialog, or null when you cancel, or while it's open already. */
async function pickStyleFile(): Promise<string | null> {
	if (picking) return null;
	picking = true;
	try {
		return await openStyleFile();
	} finally {
		picking = false;
	}
}

async function openStyleFile(): Promise<string | null> {
	const answer = await remote.dialog.showOpenDialog({ title: 'Choose a citation style', properties: ['openFile'], filters: [{ name: 'Citation style', extensions: ['csl'] }] });
	return answer.canceled ? null : (answer.filePaths[0] ?? null);
}
