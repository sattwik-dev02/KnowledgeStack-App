import Document from "../models/documentSchema.js";
import Chunk from "../models/chunkSchema.js";

// const MAX_CONTEXT_CHARACTERS = 30000;
const DEFAULT_MAX_CONTEXT_CHARACTERS = 100000;

const configuredLimit = Number(
    process.env.MAX_CONTEXT_CHARACTERS
);

const MAX_CONTEXT_CHARACTERS = (Number.isSafeInteger(configuredLimit) && configuredLimit > 0) ? configuredLimit : DEFAULT_MAX_CONTEXT_CHARACTERS;

export const getDocumentContext = async ({ documentId, userId }) => {
    const document = await Document.findOne({ _id: documentId, userId, status: "ready" }).select("_id originalName pageCount chunkCount status");

    if (!document) {
        const error = new Error(
            "Document not found or not ready."
        );
        error.statusCode = 404;
        throw error;
    }

    const chunks = await Chunk.find({ documentId: document._id, userId })
        .select("content chunkIndex pageStart pageEnd")
        .sort({ chunkIndex: 1 })
        .lean();

    if (!chunks.length) {
        const error = new Error(
            "No processed text was found for this document."
        );
        error.statusCode = 422;
        throw error;
    }

    let totalCharacters = 0;

    const contextParts = [];

    for (const chunk of chunks) {
        const source = `\n[Chunk ${chunk.chunkIndex + 1}`;
        const page = chunk.pageStart
            ? ` | Page ${chunk.pageStart}`
            : "";
        const header = `${source}${page}]\n`;

        const part = header + chunk.content + "\n";

        if (totalCharacters + part.length > MAX_CONTEXT_CHARACTERS) {
            const error = new Error(
                "This document is too large for one generation request. " +
                "Please use a shorter document for now."
            );
            error.statusCode = 413;
            throw error;
        }

        contextParts.push(part);
        totalCharacters += part.length;
    }

    return {
        document,
        chunks,
        context: contextParts.join("\n"),
        totalCharacters
    };
};
