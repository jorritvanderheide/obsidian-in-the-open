import { existsSync } from 'fs';
import { homedir } from 'os';
import { basename, join } from 'path';
import { FileSystemAdapter, Notice, PluginSettingTab, SecretComponent, type App, type SettingDefinitionItem } from 'obsidian';
import { bibliographyKind, bibliographyPaths, installedStyles, keyPropertyStatus, papersFolderStatus, stylePath } from 'obsidian-citation-core';
import { secure } from '../core/micropub';
import { loadSettings, type Settings } from '../core/settings';
import { pickStyle } from './style-picker';
import type InTheOpen from '../main';

export class SettingsTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: InTheOpen,
	) {
		super(app, plugin);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof Settings];
	}

	/** Write a value back through the loader, so what is stored is what it would read. */
	async setControlValue(key: string, value: unknown): Promise<void> {
		this.plugin.settings = loadSettings({ ...this.plugin.settings, [key]: value });
		await this.plugin.saveSettings();
		this.update();
	}

	/**
	 * A setting that must agree with something outside the plugin says when it
	 * does not: every bibliography that isn't there, or is of a kind no key is
	 * read from.
	 */
	private bibliographyStatus(): string {
		const adapter = this.app.vault.adapter;
		if (!(adapter instanceof FileSystemAdapter)) return '';
		const problems: string[] = [];
		for (const path of bibliographyPaths(this.plugin.settings.bibliography, adapter.getBasePath(), homedir())) {
			if (!existsSync(path)) problems.push(` ⚠ There's no file at ${path}, so publishing stops until you fix or remove it.`);
			else if (bibliographyKind(path) === null) problems.push(` ⚠ In the Open reads .bib and CSL JSON (.json) files, so links to the papers in ${basename(path)} are published as plain text. Export it from Zotero as Better BibTeX or CSL JSON.`);
		}
		return problems.join('');
	}

	private siteStatus(): string {
		const site = this.plugin.settings.site;
		return site === '' || secure(site) ? '' : ` ⚠ ${site} isn't https, so In the Open won't send it anything.`;
	}

	private cslStatus(): string {
		const value = this.plugin.settings.csl;
		if (value === '') return '';
		const path = stylePath(value, homedir());
		return existsSync(path) ? '' : ` ⚠ There's no citation style at ${path}.`;
	}

	/** Offer Zotero's installed styles by title, and put the one picked in the setting. */
	private async chooseStyle(): Promise<void> {
		const styles = await installedStyles(homedir());
		if (styles.length === 0) {
			new Notice(`There are no styles in ${join(homedir(), 'Zotero', 'styles')}. Install one in Zotero under Settings → Cite, or type the path to a .csl file under Citation style.`);
			return;
		}
		pickStyle(this.app, styles, (style) => void this.setControlValue('csl', style.name));
	}

	private papersStatus(): string {
		const folder = this.plugin.settings.literatureFolder;
		if (folder === '') return '';
		const status = papersFolderStatus(this.app.vault.getMarkdownFiles().map((file) => file.path), folder);
		return status === null ? '' : ` ⚠ ${status}`;
	}

	// Said without a warning sign: naming paper notes for their keys works
	// without the property, and someone who does is not doing it wrong.
	private keyStatus(): string {
		const property = this.plugin.settings.keyProperty;
		if (property === '') return '';
		const status = keyPropertyStatus(this.app.vault.getMarkdownFiles().map((file) => this.app.metadataCache.getFileCache(file)?.frontmatter), property);
		return status === null ? '' : ` ${status}`;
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
				heading: 'Posts',
				items: [
					{
						name: 'Template folder',
						desc: 'Where Post.md is, the template New post makes a note from. In the Open puts it there the first time, and after that it’s yours to edit.',
						control: { type: 'folder', key: 'templateFolder', placeholder: 'Templates/In the Open' },
					},
				],
			},
			{
				type: 'group',
				heading: 'Pandoc',
				items: [
					{
						name: 'Pandoc',
						desc: "Leave it as pandoc to use an installed pandoc, which In the Open finds by itself, or set the full path to one. If there's none, In the Open offers to download pandoc's built-in version, once.",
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
							'The .bib file Better BibTeX keeps up to date, or a CSL JSON file. For more than one, like your own library and a group library, put each on a line of its own. A file can be in your vault, or anywhere else with a path that starts with / or ~. A link to one of their citation keys, like [[marsh2024]], is published as a citation. Leave it empty to publish without citations.' +
							this.bibliographyStatus(),
						control: { type: 'textarea', key: 'bibliography', placeholder: 'Literature/library.bib', rows: 2 },
					},
					{
						name: 'Papers folder',
						desc: "Where your paper notes are. Before you publish, In the Open lists any link to a paper that isn't in your bibliography, so a changed key can't quietly turn a citation into plain text." + this.papersStatus(),
						control: { type: 'folder', key: 'literatureFolder', placeholder: 'Literature' },
					},
					{
						name: 'Citation key property',
						desc: 'The property that holds a paper note’s citation key. A link to a paper note cites its key, whatever the note is called. Paper Trail writes citekey.' + this.keyStatus(),
						control: { type: 'text', key: 'keyProperty', placeholder: 'citekey' },
					},
					{
						name: 'Citation style',
						desc: 'The name of a style Zotero has installed, such as apa or ieee, or the path to a .csl file. Leave it empty for Chicago author-date.' + this.cslStatus(),
						control: { type: 'text', key: 'csl', placeholder: 'Chicago author-date' },
					},
					{
						name: 'Choose a citation style',
						desc: 'Pick one of the styles Zotero has installed, by its name, to fill in Citation style.',
						action: () => void this.chooseStyle(),
					},
				],
			},
		];
	}
}
