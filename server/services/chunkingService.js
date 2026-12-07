import { normalizeText } from "./documentParser.js";

const DEFAULT_CHUNK_SIZE = 3500;
const DEFAULT_CHUNK_OVERLAP = 400;


// Find a suitable place to split the text.
// Prefer paragraph, line and sentence boundaries.
const findSplitPoint = (text, start, end) => {
    const minimumBoundary =
        start + Math.floor((end - start) * 0.65);

    const paragraphBreak = text.lastIndexOf("\n\n", end);

    if (paragraphBreak > minimumBoundary) {
        return paragraphBreak;
    }

    const lineBreak = text.lastIndexOf("\n", end);

    if (lineBreak > minimumBoundary) {
        return lineBreak;
    }

    const sentenceBreak = text.lastIndexOf(". ", end);

    if (sentenceBreak > minimumBoundary) {
        return sentenceBreak + 1;
    }

    const wordBreak = text.lastIndexOf(" ", end);

    if (wordBreak > minimumBoundary) {
        return wordBreak;
    }

    // If no suitable boundary exists, split at the limit.
    return end;
};


// Divide one page's text into overlapping chunks
const splitText = (
    text,
    maxChars,
    overlapChars
) => {
    const chunks = [];

    let start = 0;

    while (start < text.length) {

        let end = Math.min(
            start + maxChars,
            text.length
        );

        if (end < text.length) {
            end = findSplitPoint(text, start, end);
        }

        const content = text
            .slice(start, end)
            .trim();

        if (content) {
            chunks.push(content);
        }

        if (end >= text.length) {
            break;
        }

        // Move backward to preserve overlapping context
        let nextStart = Math.max(
            start + 1,
            end - overlapChars
        );

        // Avoid starting in the middle of a word
        while (
            nextStart < text.length &&
            !/\s/.test(text[nextStart])
        ) {
            nextStart++;
        }

        // Skip leading whitespace
        while (
            nextStart < text.length &&
            /\s/.test(text[nextStart])
        ) {
            nextStart++;
        }

        if (nextStart <= start || nextStart >= text.length) {
            break;
        }

        start = nextStart;
    }

    return chunks;
};


// Main chunking function
export const chunkPages = (
    pages,
    options = {}
) => {
    const maxChars = options.maxChars ?? DEFAULT_CHUNK_SIZE;

    const overlapChars =
        options.overlapChars ?? DEFAULT_CHUNK_OVERLAP;

    if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error("No pages supplied for chunking.");
    }

    if (
        !Number.isInteger(maxChars) ||
        maxChars < 100
    ) {
        throw new Error("Chunk size must be at least 100 characters.");
    }

    if (
        !Number.isInteger(overlapChars) ||
        overlapChars < 0 ||
        overlapChars >= maxChars
    ) {
        throw new Error("Invalid chunk overlap value.");
    }

    const allChunks = [];

    let chunkIndex = 0;

    for (const page of pages) {

        const text = normalizeText(page.text);

        // Skip pages that contain no useful text
        if (!text) {
            continue;
        }

        const pageChunks = splitText(
            text,
            maxChars,
            overlapChars
        );

        for (const content of pageChunks) {

            allChunks.push({
                content,

                chunkIndex: chunkIndex++,

                pageStart: Number.isInteger(page.pageNumber)
                    ? page.pageNumber
                    : null,

                pageEnd: Number.isInteger(page.pageNumber)
                    ? page.pageNumber
                    : null
            });
        }
    }

    return allChunks;
}