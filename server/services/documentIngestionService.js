import Chunk from "../models/chunkSchema.js";

import { extractDocumentText } from "./documentParser.js";

import { chunkPages } from "./chunkingService.js";

import { generateEmbeddings } from "./embeddingService.js";


// Main document ingestion function
export const ingestDocument = async ({ buffer, documentId, userId, originalName }) => {

    // Validate inputs
    if (!buffer || !documentId || !userId || !originalName) {
        throw new Error(
            "Missing required information for document ingestion."
        );
    }

    try {

        // STEP 1: Extract document text
        const extracted = await extractDocumentText({
            buffer,
            originalName
        });

        console.log(
            `Text extracted from ${originalName}`
        );

        // STEP 2: Divide extracted text into chunks
        const chunks = chunkPages(extracted.pages, {
            maxChars: 3500,
            overlapChars: 400
        });

        if (chunks.length === 0) {
            throw new Error(
                "No text chunks could be generated from this document."
            );
        }

        console.log(
            `Generated ${chunks.length} chunks`
        );

        // STEP 3: Generate embeddings for all chunks
        const embeddings = await generateEmbeddings(
            chunks.map(chunk => chunk.content),
            "RETRIEVAL_DOCUMENT"
        );

        if (embeddings.length !== chunks.length) {
            throw new Error(
                "Embedding count does not match chunk count."
            );
        }

        console.log(
            `Generated ${embeddings.length} embeddings`
        );

        // STEP 4: Prepare MongoDB chunk documents
        const chunkDocuments = chunks.map((chunk, index) => ({
            userId,
            documentId,

            content: chunk.content,

            embedding: embeddings[index],

            chunkIndex: chunk.chunkIndex,

            pageStart: chunk.pageStart,

            pageEnd: chunk.pageEnd
        }));

        // Remove any previous chunks in case of a retry.
        // The current upload normally has a new document ID.
        await Chunk.deleteMany({
            userId,
            documentId
        });

        // STEP 5: Save chunks and embeddings in MongoDB
        await Chunk.insertMany(
            chunkDocuments,
            { ordered: true }
        );

        console.log(
            `Successfully stored ${chunkDocuments.length} chunks`
        );

        // STEP 6: Return processing details
        return {
            pageCount: extracted.pageCount,

            chunkCount: chunkDocuments.length,

            extractedCharacterCount: extracted.fullText.length
        };

    } catch (error) {

        // Clean up partially stored chunks if ingestion fails
        try {
            await Chunk.deleteMany({
                userId,
                documentId
            });
        } catch (cleanupError) {
            console.error(
                "Failed to clean up document chunks:",
                cleanupError
            );
        }

        console.error(
            `Document ingestion failed: ${error.message}`
        );

        throw error;
    }
}