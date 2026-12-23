const saveBlob = (blob: Blob, filename: string) => {
	const url = URL.createObjectURL(blob);

	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = filename;
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();

	URL.revokeObjectURL(url);
};

/**
 * Trigger a browser download of `content` as a `.md` file.
 *
 * Purely client-side — the caller supplies markdown it already holds (the editor
 * buffer) or has fetched (`getRawRecord`). No backend endpoint is involved, so
 * there's nothing to keep in sync with the API.
 */
export const downloadMarkdown = (filename: string, content: string): void => {
	const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
	const name = filename.endsWith(".md") ? filename : `${filename}.md`;
	saveBlob(blob, name);
};

export const downloadAllMarkdownsAsZip = (blob: Blob, filename = "adrs.zip") => saveBlob(blob, filename);
