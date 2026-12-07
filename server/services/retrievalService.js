import mongoose from "mongoose";

import Chunk from "../models/chunkSchema.js";

const INDEX_NAME = "chunk_vector_index";

export const retrieveRelevantChunks = async ({
    queryEmbedding,
    userId,
    documentIds,
    limit = 6
}) => {
    if (!Array.isArray(documentIds) || documentIds.length === 0) {
        throw new Error("At least one document must be selected.");
    }

    if (
        !mongoose.isValidObjectId(userId) ||
        documentIds.some(id => !mongoose.isValidObjectId(id))
    ) {
        throw new Error("Invalid user or document ID.");
    }

    if (
        !Array.isArray(queryEmbedding) ||
        queryEmbedding.length !== 768
    ) {
        throw new Error("Query embedding must contain 768 dimensions.");
    }

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 20
    ) {
        throw new Error("Retrieval limit must be between 1 and 20.");
    }

    const userObjectId = new mongoose.Types.ObjectId(
        String(userId)
    );

    const selectedDocumentIds = [
        ...new Set(documentIds.map(id => String(id)))
    ].map(id => new mongoose.Types.ObjectId(id));

    // Check how many chunks match the selected documents
    // const matchingChunkCount = await Chunk.countDocuments({
    //     userId: userObjectId,
    //     documentId: {
    //         $in: selectedDocumentIds
    //     }
    // });

    // console.log("Total matching chunks:", matchingChunkCount);

    // // Inspect one matching chunk
    // const sampleChunk = await Chunk.findOne({
    //     userId: userObjectId,
    //     documentId: {
    //         $in: selectedDocumentIds
    //     }
    // })
    //     .select("content embedding userId documentId chunkIndex")
    //     .lean();

    // console.log("Sample chunk:", {
    //     found: !!sampleChunk,
    //     content: sampleChunk?.content?.slice(0, 150),
    //     embeddingLength: sampleChunk?.embedding?.length,
    //     userId: sampleChunk?.userId?.toString(),
    //     documentId: sampleChunk?.documentId?.toString()
    // });

    const chunks = await Chunk.aggregate([
        {
            $vectorSearch: {
                index: INDEX_NAME,
                path: "embedding",
                queryVector: queryEmbedding,
                numCandidates: Math.max(100, limit * 20),
                limit,

                filter: {
                    userId: userObjectId,
                    documentId: {
                        $in: selectedDocumentIds
                    }
                }
            }
        },
        {
            $project: {
                content: 1,
                documentId: 1,
                chunkIndex: 1,
                pageStart: 1,
                pageEnd: 1,
                score: {
                    $meta: "vectorSearchScore"
                }
            }
        }
    ]);
    // debuging
    // const unfilteredResults = await Chunk.aggregate([
    //     {
    //         $vectorSearch: {
    //             index: "chunk_vector_index",
    //             path: "embedding",
    //             queryVector: queryEmbedding,
    //             numCandidates: 100,
    //             limit: 6
    //         }
    //     },
    //     {
    //         $project: {
    //             content: 1,
    //             documentId: 1,
    //             userId: 1,
    //             score: {
    //                 $meta: "vectorSearchScore"
    //             }
    //         }
    //     }
    // ]);

    // console.log("Unfiltered results:", unfilteredResults.length);

    // console.log(
    //     "Unfiltered chunks:",
    //     unfilteredResults.map(chunk => ({
    //         content: chunk.content.slice(0, 100),
    //         documentId: chunk.documentId.toString(),
    //         userId: chunk.userId.toString(),
    //         score: chunk.score
    //     }))
    // );

    return chunks;
};
