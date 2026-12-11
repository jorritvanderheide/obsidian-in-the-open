import { describe, expect, it } from 'vitest';
import { readUploads, uploadedTo, withoutUpload, withUpload } from '../src/core/uploads';

const site = 'https://bw20.nl';

describe('uploads', () => {
	it('remembers where an image went on a site, by its fingerprint, and on that site only', () => {
		const uploads = withUpload({}, site, 'abc', 'https://bw20.nl/media/bed.png');
		expect(uploadedTo(uploads, site, 'abc')).toBe('https://bw20.nl/media/bed.png');
		expect(uploadedTo(uploads, site, 'def')).toBeNull();
		expect(uploadedTo(uploads, 'https://other.org', 'abc')).toBeNull();
	});

	it('forgets an image the site no longer serves, and a site with none left', () => {
		const two = withUpload(withUpload({}, site, 'abc', 'a'), site, 'def', 'd');
		expect(withoutUpload(two, site, 'abc')).toEqual({ [site]: { def: 'd' } });
		expect(withoutUpload(withoutUpload(two, site, 'abc'), site, 'def')).toEqual({});
		expect(withoutUpload(two, 'https://other.org', 'abc')).toEqual(two);
	});

	it('reads back what was saved, and nothing that is not in its shape', () => {
		const saved = { [site]: { abc: 'a', bad: 3 }, 'https://empty.org': {}, 'https://wrong.org': 'x' };
		expect(readUploads(saved)).toEqual({ [site]: { abc: 'a' } });
		expect(readUploads(null)).toEqual({});
		expect(readUploads(['x'])).toEqual({});
	});
});
