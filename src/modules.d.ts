// The core's filters and font, bundled as text and bytes by esbuild: see
// `loader` in esbuild.config.mjs. Declared here because the core's own
// declarations are not part of what this plugin imports from it.
declare module '*.lua' {
	const source: string;
	export default source;
}

declare module '*.ttf' {
	const bytes: Uint8Array;
	export default bytes;
}

// The part of Electron the settings tab uses, for the file dialog. Obsidian
// provides Electron at run time, so esbuild leaves it out (`external`).
declare module 'electron' {
	export const remote: {
		dialog: {
			showOpenDialog(options: {
				title?: string;
				defaultPath?: string;
				filters?: { name: string; extensions: string[] }[];
				properties?: string[];
			}): Promise<{ canceled: boolean; filePaths: string[] }>;
		};
	};
}
