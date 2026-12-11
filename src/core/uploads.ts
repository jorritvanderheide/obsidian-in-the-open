// The images In the Open uploaded, kept on this device: for each site, the
// address each image went to, by a fingerprint of its content. Micropub can't
// delete media, so an image uploaded again on every update would leave a copy
// on the site each time. With this, an image the site has already goes in by
// its address, and only a new or changed one is uploaded. Pure, so it's tested
// with plain objects.

/** For each site, the address each image was uploaded to, by the fingerprint of its content. */
export type Uploads = Record<string, Record<string, string>>;

/** What was saved, keeping only sites with fingerprints and their addresses as text. */
export function readUploads(data: unknown): Uploads {
	const record = (value: unknown) => (value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
	const all = record(data);
	if (all === null) return {};
	const uploads: Uploads = {};
	for (const [site, images] of Object.entries(all)) {
		const kept = Object.entries(record(images) ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
		if (kept.length > 0) uploads[site] = Object.fromEntries(kept);
	}
	return uploads;
}

/** Where an image with this fingerprint went on the site, or null when it wasn't uploaded there from this device. */
export function uploadedTo(uploads: Uploads, site: string, fingerprint: string): string | null {
	return uploads[site]?.[fingerprint] ?? null;
}

/** With an image's address on the site, by its fingerprint. */
export function withUpload(uploads: Uploads, site: string, fingerprint: string, address: string): Uploads {
	return { ...uploads, [site]: { ...uploads[site], [fingerprint]: address } };
}

/** Without an image whose address the site no longer serves, so it's uploaded again. */
export function withoutUpload(uploads: Uploads, site: string, fingerprint: string): Uploads {
	const images = Object.fromEntries(Object.entries(uploads[site] ?? {}).filter(([each]) => each !== fingerprint));
	const rest = Object.fromEntries(Object.entries(uploads).filter(([each]) => each !== site));
	return Object.keys(images).length > 0 ? { ...rest, [site]: images } : rest;
}
