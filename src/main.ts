import { debounce, Notice, Plugin, TFile } from 'obsidian';
import { ExportError, failureMessage } from 'obsidian-citation-core';
import { newPost } from './commands/new-post';
import { linkingToUpdate, noteDeleted, noteMoved, postOf, publish, withdraw } from './commands/publish';
import { setCategories } from './commands/set-categories';
import { PUBLISH_SUBMENU, useGroup } from './core/menu-groups';
import { loadSettings, type Settings } from './core/settings';
import { SettingsTab } from './ui/settings-tab';
import { decorate, undecorate } from './ui/title-bar';

export default class InTheOpen extends Plugin {
	settings!: Settings;

	/** Notes being sent now: their title bar offers no step until they're done. */
	private readonly sending = new Set<TFile>();
	private unloaded = false;

	async onload() {
		this.settings = loadSettings(await this.loadData());
		const settingsTab = new SettingsTab(this.app, this);
		this.addSettingTab(settingsTab);
		this.app.workspace.onLayoutReady(() => void settingsTab.refresh());

		this.addCommand({ id: 'new-post', name: 'New post', callback: () => this.attempt(newPost(this)) });

		// Publish any note; withdraw or restore only one that has a post.
		const commands: { id: string; name: string; icon: string; published: boolean; run: (file: TFile) => Promise<void> }[] = [
			{ id: 'publish', name: 'Publish note', icon: 'send', published: false, run: (file) => this.publish(file, false) },
			{ id: 'draft', name: 'Publish note as a draft', icon: 'file-up', published: false, run: (file) => this.publish(file, true) },
			{ id: 'withdraw', name: 'Withdraw note', icon: 'archive', published: true, run: (file) => this.send(file, () => withdraw(this, file, false)) },
			{ id: 'restore', name: 'Restore note', icon: 'archive-restore', published: true, run: (file) => this.send(file, () => withdraw(this, file, true)) },
			{ id: 'set-categories', name: 'Set categories', icon: 'tags', published: false, run: (file) => setCategories(this, file) },
		];
		const available = (file: TFile | null, published: boolean): file is TFile =>
			file?.extension === 'md' && (!published || postOf(this, file) !== null);

		for (const command of commands) {
			this.addCommand({
				id: command.id,
				name: command.name,
				checkCallback: (checking) => {
					const file = this.app.workspace.getActiveFile();
					if (!available(file, command.published)) return false;
					if (!checking) this.attempt(command.run(file));
					return true;
				},
			});
		}

		this.registerEvent(
			this.app.workspace.on('file-menu', (menu, file) => {
				if (!(file instanceof TFile)) return;
				const offered = commands.filter((command) => available(file, command.published));
				if (offered.length === 0) return;
				// One Publish row with these behind it, in the group for what a note
				// can be turned into (`core/menu-groups.ts`). Where a menu can't do
				// that, a row each among Obsidian's own actions, as it was.
				const section = useGroup(menu, 'output.publish', PUBLISH_SUBMENU) ?? 'action';
				for (const command of offered) {
					menu.addItem((item) =>
						item
							.setTitle(command.name)
							.setIcon(command.icon)
							.setSection(section)
							.onClick(() => this.attempt(command.run(file))),
					);
				}
			}),
		);

		// A new post sent without hearing back is remembered by its note's path,
		// which follows the note.
		this.registerEvent(this.app.vault.on('rename', (file, old) => noteMoved(this.app, old, file.path)));
		this.registerEvent(this.app.vault.on('delete', (file) => noteDeleted(this.app, file.path)));

		// The title bar follows the note: a view rebuilds its actions when it
		// switches between editing and reading, and a post's status changes in
		// its properties, which the metadata cache says.
		this.registerEvent(this.app.workspace.on('layout-change', () => this.decorate()));
		this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.decorate()));
		this.registerEvent(this.app.workspace.on('file-open', () => this.decorate()));
		this.registerEvent(this.app.metadataCache.on('changed', () => this.decorate()));
		this.app.workspace.onLayoutReady(() => this.decorate());
	}

	onunload() {
		this.unloaded = true;
		undecorate(this.app);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	/**
	 * Deferred, because `layout-change` fires before a view rebuilds its
	 * actions, and coalesced, because opening a note fires several events in a
	 * row.
	 */
	private readonly decorate = debounce(
		() => {
			if (this.unloaded) return;
			decorate(this.app, {
				publish: (file, draft) => this.attempt(this.publish(file, draft)),
				withdraw: (file, back) => this.attempt(this.send(file, () => withdraw(this, file, back))),
				busy: (file) => this.sending.has(file),
			});
		},
		20,
		true,
	);

	/**
	 * Publish a note. The first time it's public, the posts that link to it
	 * show that link as words: after asking, each is updated, one at a time,
	 * so the link goes to its post. One that fails says so, and the rest go on.
	 */
	private async publish(file: TFile, draft: boolean): Promise<void> {
		let wentPublic = false;
		await this.send(file, async () => {
			wentPublic = await publish(this, file, draft);
		});
		if (!wentPublic) return;
		for (const post of await linkingToUpdate(this, file)) {
			try {
				await this.send(post, async () => {
					await publish(this, post, false);
				});
			} catch (error) {
				this.report(error);
			}
		}
	}

	/**
	 * One send at a time for each note, from the title bar, a command or a menu:
	 * a second publish of a new note would make a second post. Kept by the note
	 * itself, not its path, so renaming it while it's sent changes nothing.
	 */
	private async send(file: TFile, start: () => Promise<void>): Promise<void> {
		if (this.sending.has(file)) {
			new Notice(`${file.basename} is still being sent. Wait until it's done, then try again.`, 5000);
			return;
		}
		this.sending.add(file);
		this.decorate();
		try {
			await start();
		} finally {
			this.sending.delete(file);
			this.decorate();
		}
	}

	/** Every failure becomes a notice. A rejection left unhandled is swallowed, and a publish that failed looks like one that never started. */
	private attempt(done: Promise<void>) {
		done.catch((error: unknown) => this.report(error));
	}

	/** A failure with a sentence written for it as it is, and any other as a bug. */
	private report(error: unknown) {
		if (!(error instanceof ExportError)) console.error(error);
		new Notice(failureMessage(error, 'In the Open'), 0);
	}
}
