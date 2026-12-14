// New post: a note made from the post template, marked as a post, so its
// title bar offers to publish it.
import { normalizePath, parseYaml } from 'obsidian';
import { PublishError } from '../core/micropub';
import { STATUS_PROPERTY } from '../core/status';
import { SETTINGS_TAB } from '../core/settings';
import { fill, noteName, otherCapitals, POST_TEMPLATE, templateRefusal } from '../core/template';
import { ask } from '../ui/prompt';
import type { Context } from '../context';

export async function newPost(context: Context): Promise<void> {
	const { app } = context;
	const title = await ask(app, { title: 'New post', placeholder: 'Its title', cta: 'Create' });
	if (title === null) return;
	const name = noteName(title);
	if (name === '') throw new PublishError("A post's title needs at least one letter or digit, because it becomes the note's name.");

	const folder = app.fileManager.getNewFileParent(app.workspace.getActiveFile()?.path ?? '');
	const path = normalizePath(`${folder.path}/${name}.md`);
	// Asked of the disk too, which on macOS and Windows has a note written with other capitals.
	if (app.vault.getAbstractFileByPath(path) || (await app.vault.adapter.exists(path))) throw new PublishError(`There's already a note at ${path}. Give the post another title.`);

	const { text, at } = await template(context);
	// Checked before the note is made, since it's marked as a post in its properties.
	const refused = templateRefusal(text, title, at, parses);
	if (refused !== null) throw new PublishError(refused);
	const body = fill(text, { title });
	// With a frontmatter block, even an empty one: processFrontMatter decides
	// what to replace from the metadata cache, which hasn't seen a file this
	// new, and on a file without a block it can eat the first lines.
	const file = await app.vault.create(path, body.startsWith('---\n') ? body : `---\n---\n${body}`);
	await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
		frontmatter[STATUS_PROPERTY] = 'unpublished';
	});
	await app.workspace.getLeaf(false).openFile(file);
}

/** Whether `yaml` is valid, as Obsidian reads properties. */
function parses(yaml: string): boolean {
	try {
		parseYaml(yaml);
		return true;
	} catch {
		return false;
	}
}

/**
 * The template's text and where it is, seeded from the built-in copy when it
 * isn't there. Seeded on use rather than on load, so the plugin writes nothing
 * into a vault that hasn't asked for anything.
 */
async function template(context: Context): Promise<{ text: string; at: string }> {
	const { app, settings } = context;
	const setting = normalizePath(settings.templateFolder);
	const folder = (await listed(context, setting)) ?? (await app.vault.createFolder(setting)).path;
	const path = normalizePath(`${folder}/${POST_TEMPLATE.file}`);
	const at = await listed(context, path);
	const existing = at === null ? null : app.vault.getFileByPath(at);
	if (existing) return { text: await app.vault.cachedRead(existing), at: existing.path };
	return { text: await app.vault.cachedRead(await app.vault.create(path, POST_TEMPLATE.content)), at: path };
}

/**
 * The path Obsidian lists `path` by, or null when it isn't there. Asked of the
 * disk too, which on macOS and Windows ignores capitals: there, a folder set
 * as `templates` is the `Templates` Obsidian lists, and making it again fails.
 */
async function listed(context: Context, path: string): Promise<string | null> {
	const { app } = context;
	if (app.vault.getAbstractFileByPath(path)) return path;
	if (!(await app.vault.adapter.exists(path))) return null;
	const found = otherCapitals(app.vault.getAllLoadedFiles().map((file) => file.path), path);
	if (found !== null) return found;
	// On the disk, and not in Obsidian's list, as in a folder whose name starts with a dot.
	throw new PublishError(`Obsidian doesn't show the template folder, so New post can't use the template in it. Choose a folder Obsidian shows under ${SETTINGS_TAB} → Template folder (${path}).`);
}
