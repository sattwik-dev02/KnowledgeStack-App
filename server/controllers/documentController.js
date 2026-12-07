import Chunk from "../models/chunkSchema.js";
import Conversation from "../models/conversationSchema.js";
import Document from "../models/documentSchema.js";
import Flashcard from "../models/flashcardSchema.js";
import Message from "../models/messageSchema.js";
import Quiz from "../models/quizSchema.js";
import { ingestDocument } from "../services/documentIngestionService.js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { supabase, DOCUMENT_BUCKET } from "../config/supabase.js";

const controllerDirectory = path.dirname(fileURLToPath(import.meta.url));
const documentUploadDirectory = path.resolve(controllerDirectory, "../uploads/documents");

// Upload document to Supabase Storage
// POST /api/documents/upload
export const uploadDocument = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            error: "Please upload a document."
        });
    }

    let document;
    let uploadedStoragePath = null;

    try {
        // STEP 1: Create a new document instance
        document = new Document({
            userId: req.userId,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            status: "processing"
        });

        // STEP 2: Generate a unique storage path
        // Extract the filename safely, removing any directory path
        const originalFileName = path.basename(req.file.originalname.replace(/\\/g, "/"));

        // Sanitize the filename for storage
        const fileName = originalFileName.replace(/[^a-zA-Z0-9._-]/g, "_");

        const storagePath = `users/${req.userId}/documents/${document._id}/${fileName}`;

        // STEP 3: Upload document to Supabase
        const { data, error } = await supabase
            .storage
            .from(DOCUMENT_BUCKET)
            .upload(
                storagePath,
                req.file.buffer,
                {
                    contentType: req.file.mimetype,
                    cacheControl: "3600",
                    upsert: false
                }
            );

        if (error) {
            throw error;
        }

        uploadedStoragePath = storagePath;
        console.log("Document uploaded to Supabase:", data.path);

        // STEP 4: Save Supabase storage path in MongoDB
        document.filePath = storagePath;
        await document.save();

        // STEP 5: Process document using existing RAG pipeline
        const result = await ingestDocument({
            buffer: req.file.buffer,
            documentId: document._id,
            userId: req.userId,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype
        });

        // STEP 6: Update document processing status
        document.status = "ready";
        document.pageCount = result.pageCount ?? null;
        document.chunkCount = result.chunkCount;
        await document.save();

        // STEP 7: Send response
        return res.status(201).json({
            success: true,
            message: "Document uploaded and processed successfully.",
            data: document
        });
    } catch (error) {
        console.error("Document upload failed:", error);

        // If MongoDB document was not saved, remove the uploaded Supabase object.
        if (document?.isNew && uploadedStoragePath) {
            const { error: cleanupError } = await supabase
                .storage
                .from(DOCUMENT_BUCKET)
                .remove([uploadedStoragePath]);

            if (cleanupError) {
                console.error(
                    "Failed to clean up Supabase upload:",
                    cleanupError
                );
            }
        }

        // If document was saved but ingestion failed, mark its processing status as failed.
        if (document && !document.isNew) {
            document.status = "failed";
            document.errorMessage = "Document processing failed.";

            await document.save().catch(saveError => {
                console.error(
                    "Failed to update document status:",
                    saveError
                );
            });
        }

        throw error;
    }
};

// Get all user documents, GET /api/documents
export const getDocuments = async (req, res) => {
    try {
        const documents = await Document.aggregate([
            {
                $match: { userId: new mongoose.Types.ObjectId(req.userId) }
            },
            {
                $lookup: {
                    from: 'flashcards',
                    localField: '_id',
                    foreignField: 'documentId',
                    as: 'flashcardSets'
                }
            },
            {
                $lookup: {
                    from: 'quizzes',
                    localField: '_id',
                    foreignField: 'documentId',
                    as: 'quizzes'
                }
            },
            {
                $lookup: {
                    from: 'conversations',
                    localField: '_id',
                    foreignField: 'documentIds',
                    as: 'chats'
                }
            },
            {
                $addFields: {
                    flashcardCount: { $size: '$flashcardSets' },
                    quizCount: { $size: '$quizzes' },
                    chatCount: { $size: '$chats' },
                }
            },
            {
                $project: {
                    extractedText: 0,
                    chunks: 0,
                    flashcardSets: 0,
                    quizzes: 0,
                    chats: 0
                }
            },
            {
                $sort: { uploadDate: -1 }
            }
        ]);
        return res.status(200).json({
            success: true,
            count: documents.length,
            data: documents
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Get single document with chunks, GET /api/documents/:id
export const getDocument = async (req, res) => {
    try {
        const { documentId } = req.params;

        if (!mongoose.isValidObjectId(documentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID."
            });
        }

        const document = await Document.findOne({
            _id: documentId,
            userId: req.userId
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found."
            });
        }

        // Get counts of associated flashcards and quizzes
        const flashcardCount = await Flashcard.countDocuments({ documentId: document._id, userId: req.userId });
        const quizCount = await Quiz.countDocuments({ documentId: document._id, userId: req.userId });
        const chatCount = await Conversation.countDocuments({ documentIds: document._id, userId: req.userId });

        // Update last accessed
        document.lastAccessed = Date.now();
        await document.save();

        // Combine document data with counts
        const documentData = document.toObject();
        documentData.flashcardCount = flashcardCount;
        documentData.quizCount = quizCount;
        documentData.chatCount = chatCount;

        return res.status(200).json({
            success: true,
            data: documentData
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
}

// Generate a temporary URL for viewing a private document
// GET /api/documents/:documentId/file-url
export const getDocumentFileUrl = async (req, res) => {
    try {
        const { documentId } = req.params;

        if (!mongoose.isValidObjectId(documentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID."
            });
        }

        // Find document belonging to the logged-in user
        const document = await Document.findOne({
            _id: documentId,
            userId: req.userId
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found."
            });
        }

        // Generate signed URL valid for 4 hours
        const expiresIn = 60 * 60 * 4;

        const { data, error } = await supabase
            .storage
            .from(DOCUMENT_BUCKET)
            .createSignedUrl(document.filePath, expiresIn);

        if (error) {
            throw error;
        }

        return res.status(200).json({
            success: true,
            data: {
                signedUrl: data.signedUrl,
                expiresIn
            }
        });
    } catch (error) {
        console.error("Failed to generate document URL:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete document, DELETE /api/documents/:id
export const deleteDocument = async (req, res) => {
    const { documentId } = req.params;

    if (!mongoose.isValidObjectId(documentId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid document ID."
        });
    }

    const document = await Document.findOne({
        _id: documentId,
        userId: req.userId
    });

    if (!document) {
        return res.status(404).json({
            success: false,
            message: "Document not found."
        });
    }

    // Use a transaction to keep related database changes consistent.
    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {

            // Delete all chunks belonging to the document
            await Chunk.deleteMany({
                documentId: document._id,
                userId: req.userId
            }).session(session);

            // Remove document from conversations
            await Conversation.updateMany(
                {
                    userId: req.userId,
                    documentIds: document._id
                },
                {
                    $pull: {
                        documentIds: document._id
                    }
                },
                { session }
            );

            // Remove its citation references from old messages
            await Message.updateMany(
                {
                    userId: req.userId
                },
                {
                    $pull: {
                        sources: {
                            documentId: document._id
                        },
                        retrievalDocumentIds: document._id
                    }
                },
                { session }
            );

            // Delete document metadata
            await Document.deleteOne({
                _id: document._id,
                userId: req.userId
            }).session(session);

        });

        // Remove the stored file after the MongoDB transaction commits.
        try {
            const isLegacyLocalFile = /^https?:\/\//i.test(document.filePath);

            if (isLegacyLocalFile) {
                // Clean up files uploaded using the old Multer disk storage.
                const storedFilePath = path.join(
                    documentUploadDirectory,
                    path.basename(document.originalName)
                );

                try {
                    await fs.unlink(storedFilePath);
                } catch (error) {
                    if (error.code !== "ENOENT") {
                        throw error;
                    }
                }
            } else {
                // Delete the Supabase Storage object.
                const { error } = await supabase
                    .storage
                    .from(DOCUMENT_BUCKET)
                    .remove([document.filePath]);

                if (error) {
                    throw error;
                }
            }
        } catch (error) {
            // Database deletion has already succeeded.
            // Log cleanup failure rather than reporting a failed deletion.
            console.error(
                "Document deleted from MongoDB, but file cleanup failed:",
                error
            );
        }

        return res.status(200).json({
            success: true,
            message: "Document and its associated data deleted successfully."
        });

    } finally {
        await session.endSession();
    }
}
