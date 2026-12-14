import { describe, expect, it } from 'vitest';
import { addressOf, brokenProperties, goesPublic, linkable, nextStep, notRecorded, refusal, statusOf } from '../src/core/status';

describe('statusOf', () => {
	it('knows a note that is no post', () => {
		expect(statusOf(undefined)).toBeNull();
		expect(statusOf({ tags: ['x'] })).toBeNull();
	});

	it('reads where a post stands', () => {
		expect(statusOf({ 'post-status': 'unpublished' })).toBe('unpublished');
		expect(statusOf({ 'post-status': 'draft', 'published-url': 'https://bw20.nl/log/a/' })).toBe('draft');
		expect(statusOf({ 'post-status': 'withdrawn', 'published-url': 'https://bw20.nl/log/a/' })).toBe('withdrawn');
	});

	it('is published with an address and no status, as a note published before there was one', () => {
		expect(statusOf({ 'published-url': 'https://bw20.nl/log/a/' })).toBe('published');
		expect(statusOf({ 'published-url': 'https://bw20.nl/log/a/', 'post-status': 'nonsense' })).toBe('published');
	});

	it('is unpublished without an address, whatever its status says', () => {
		expect(statusOf({ 'post-status': 'draft' })).toBe('unpublished');
		expect(statusOf({ 'post-status': 'published', 'published-url': ' ' })).toBe('unpublished');
	});
});

describe('refusal', () => {
	it('restores a withdrawn post before it is updated, and only a withdrawn one', () => {
		expect(refusal('publish', 'withdrawn', 'Notes')).toBe('Notes is withdrawn. Restore it first, then publish it again to update it.');
		expect(refusal('draft', 'withdrawn', 'Notes')).toBe('Notes is withdrawn. Restore it first, then publish it again to update it.');
		expect(refusal('withdraw', 'withdrawn', 'Notes')).toBe('Notes is withdrawn already.');
		expect(refusal('restore', 'published', 'Notes')).toBe("Notes isn't withdrawn, so there's nothing to restore.");
		expect(refusal('restore', 'draft', 'Notes')).toBe("Notes isn't withdrawn, so there's nothing to restore.");
	});

	it('lets the rest through', () => {
		for (const status of [null, 'unpublished', 'draft', 'published'] as const) {
			expect(refusal('publish', status, 'Notes')).toBeNull();
			expect(refusal('draft', status, 'Notes')).toBeNull();
		}
		expect(refusal('withdraw', 'published', 'Notes')).toBeNull();
		expect(refusal('withdraw', 'draft', 'Notes')).toBeNull();
		expect(refusal('restore', 'withdrawn', 'Notes')).toBeNull();
	});
});

describe('brokenProperties', () => {
	it('says what the mistake stops, in the words publishing has always used', () => {
		const advice = "Open the note in source mode, where Obsidian shows what's wrong.";
		expect(brokenProperties('Notes', 'publish')).toBe(`The properties of Notes have a mistake in them, so In the Open can't publish it. ${advice}`);
		expect(brokenProperties('Notes', 'draft')).toBe(`The properties of Notes have a mistake in them, so In the Open can't publish it. ${advice}`);
		expect(brokenProperties('Notes', 'withdraw')).toBe(`The properties of Notes have a mistake in them, so In the Open can't withdraw it. ${advice}`);
		expect(brokenProperties('Notes', 'restore')).toBe(`The properties of Notes have a mistake in them, so In the Open can't restore it. ${advice}`);
		expect(brokenProperties('Notes', 'categories')).toBe(`The properties of Notes have a mistake in them, so In the Open can't set its categories. ${advice}`);
		expect(brokenProperties('Notes', 'link')).toBe(`The properties of Notes have a mistake in them, so In the Open can't link it to its post. ${advice}`);
	});
});

describe('notRecorded', () => {
	it('says what the site did, and what to write into the note by hand', () => {
		const middle = "but the note couldn't be changed to say so, because its properties have a mistake in them. Open the note in source mode, where Obsidian shows what's wrong.";
		expect(notRecorded('Notes', 'bw20.nl', 'publish')).toBe(`bw20.nl published Notes, ${middle} Once it's fixed, set its post-status property to published.`);
		expect(notRecorded('Notes', 'bw20.nl', 'draft')).toBe(`bw20.nl took the draft of Notes, ${middle} Once it's fixed, set its post-status property to draft.`);
		expect(notRecorded('Notes', 'bw20.nl', 'withdraw')).toBe(`bw20.nl withdrew Notes, ${middle} Once it's fixed, set its post-status property to withdrawn.`);
		expect(notRecorded('Notes', 'bw20.nl', 'restore')).toBe(`bw20.nl restored Notes, ${middle} Once it's fixed, set its post-status property to published.`);
		expect(notRecorded('Notes', 'bw20.nl', 'discard')).toBe(`bw20.nl discarded the draft of Notes, ${middle} Once it's fixed, remove its published-url property and set its post-status property to unpublished.`);
	});
});

describe('linkable', () => {
	it('lets a post link to a published or withdrawn post, and never to a draft', () => {
		expect(linkable('published')).toBe(true);
		expect(linkable('withdrawn')).toBe(true);
		expect(linkable('draft')).toBe(false);
		expect(linkable('unpublished')).toBe(false);
		expect(linkable(null)).toBe(false);
	});
});

describe('goesPublic', () => {
	it('is a new post, or a draft being published', () => {
		expect(goesPublic(false, false, false)).toBe(true);
		expect(goesPublic(true, true, false)).toBe(true);
	});

	it("isn't a draft, or an update of a published post", () => {
		expect(goesPublic(false, false, true)).toBe(false);
		expect(goesPublic(true, true, true)).toBe(false);
		expect(goesPublic(true, false, false)).toBe(false);
	});
});

describe('addressOf', () => {
	it("is the post's address, trimmed", () => {
		expect(addressOf({ 'published-url': ' https://bw20.nl/log/a/ ' })).toBe('https://bw20.nl/log/a/');
	});

	it('is null without one, or with one that is empty or not text', () => {
		expect(addressOf(undefined)).toBeNull();
		expect(addressOf({ 'post-status': 'draft' })).toBeNull();
		expect(addressOf({ 'published-url': ' ' })).toBeNull();
		expect(addressOf({ 'published-url': 3 })).toBeNull();
	});
});

describe('nextStep', () => {
	it('sends an unpublished post as a draft, and publishes a draft', () => {
		expect(nextStep('unpublished')).toBe('draft');
		expect(nextStep('draft')).toBe('publish');
	});

	it('has no step left for a published or withdrawn post', () => {
		expect(nextStep('published')).toBeNull();
		expect(nextStep('withdrawn')).toBeNull();
	});
});
