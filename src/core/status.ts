// Where a note's post stands, from the note's own properties: the frontmatter
// is the record, so a note says what it is wherever it is opened. Pure, so the
// title bar and the commands read it the same way.

/** The property that holds a published note's post, its address. */
export const POST_PROPERTY = 'published-url';

/** The property that says where the post stands. */
export const STATUS_PROPERTY = 'post-status';

/** A note made with New post starts unpublished; publishing moves it on. */
export type PostStatus = 'unpublished' | 'draft' | 'published' | 'withdrawn';

const STATUSES: PostStatus[] = ['unpublished', 'draft', 'published', 'withdrawn'];

/** What a command does to a note's post. */
export type Action = 'publish' | 'draft' | 'withdraw' | 'restore';

/**
 * Why `action` doesn't fit a post that stands at `status`, as a sentence about
 * the note called `name`, or null when it does. A withdrawn post is restored
 * before it is updated, and only a withdrawn one is restored: otherwise the
 * note would say one thing and the site another.
 */
export function refusal(action: Action, status: PostStatus | null, name: string): string | null {
	if (status === 'withdrawn' && (action === 'publish' || action === 'draft')) return `${name} is withdrawn. Restore it first, then publish it again to update it.`;
	if (status === 'withdrawn' && action === 'withdraw') return `${name} is withdrawn already.`;
	if (status !== 'withdrawn' && action === 'restore') return `${name} isn't withdrawn, so there's nothing to restore.`;
	return null;
}

/** What a command does to a note's properties: an action on its post, setting its categories, or linking it to a post it lost track of. */
export type Change = Action | 'categories' | 'link';

const CHANGES: Record<Change, string> = {
	publish: 'publish it',
	draft: 'publish it',
	withdraw: 'withdraw it',
	restore: 'restore it',
	categories: 'set its categories',
	link: 'link it to its post',
};

/**
 * Why `change` can't be made to the note called `name`, whose properties
 * Obsidian can't read. Said before anything is asked or sent, since the
 * command ends by writing into them.
 */
export function brokenProperties(name: string, change: Change): string {
	return `The properties of ${name} have a mistake in them, so In the Open can't ${CHANGES[change]}. Open the note in source mode, where Obsidian shows what's wrong.`;
}

/** What the site did to a post before its note was to say so: an update is published, or kept a draft. */
export type Done = 'publish' | 'draft' | 'withdraw' | 'restore' | 'discard';

/**
 * The site at `host` did `done` to the post of the note called `name`, and the
 * note couldn't be changed to say so, because its properties broke in the
 * meantime. What to write into them by hand, once they're fixed, so the note
 * and the site agree again.
 */
export function notRecorded(name: string, host: string, done: Done): string {
	const did = { publish: `published ${name}`, draft: `took the draft of ${name}`, withdraw: `withdrew ${name}`, restore: `restored ${name}`, discard: `discarded the draft of ${name}` }[done];
	const set = {
		publish: `set its ${STATUS_PROPERTY} property to published`,
		draft: `set its ${STATUS_PROPERTY} property to draft`,
		withdraw: `set its ${STATUS_PROPERTY} property to withdrawn`,
		restore: `set its ${STATUS_PROPERTY} property to published`,
		discard: `remove its ${POST_PROPERTY} property and set its ${STATUS_PROPERTY} property to unpublished`,
	}[done];
	return `${host} ${did}, but the note couldn't be changed to say so, because its properties have a mistake in them. Open the note in source mode, where Obsidian shows what's wrong. Once it's fixed, ${set}.`;
}

/**
 * The next step for a post that stands at `status`, as its title bar offers
 * it: an unpublished post goes up as a draft, and a draft is published. A
 * published or withdrawn post has no step left.
 */
export function nextStep(status: PostStatus): 'draft' | 'publish' | null {
	return status === 'unpublished' ? 'draft' : status === 'draft' ? 'publish' : null;
}

/**
 * Whether another post may link to a post that stands at `status`. A draft's
 * address is only for whoever has it, so a link to a draft goes out as its
 * words until the draft is published. A withdrawn post's address keeps
 * working, and links to it still lead there.
 */
export function linkable(status: PostStatus | null): boolean {
	return status === 'published' || status === 'withdrawn';
}

/**
 * Whether a send makes a note public for the first time: a new post, or a
 * draft being published. Until then, the posts that link to it show its link
 * as words.
 */
export function goesPublic(existing: boolean, wasDraft: boolean, draft: boolean): boolean {
	return !draft && (!existing || wasDraft);
}

/**
 * Where the note's post stands, or null for a note that isn't a post.
 *
 * A note is a post when it has either property. Without an address it is
 * unpublished, whatever its status says. With one and no status, as a note
 * published before there was a status, it is published.
 */
export function statusOf(frontmatter: Record<string, unknown> | undefined): PostStatus | null {
	const status = frontmatter?.[STATUS_PROPERTY];
	if (addressOf(frontmatter) === null) return status === undefined ? null : 'unpublished';
	return STATUSES.includes(status as PostStatus) && status !== 'unpublished' ? (status as PostStatus) : 'published';
}

/** The address of the note's post, trimmed, or null when it has none. */
export function addressOf(frontmatter: Record<string, unknown> | undefined): string | null {
	const url = frontmatter?.[POST_PROPERTY];
	return typeof url === 'string' && url.trim() !== '' ? url.trim() : null;
}
