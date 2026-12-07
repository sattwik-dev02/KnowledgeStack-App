import mongoose from "mongoose";

import Conversation from "../models/conversationSchema.js";
import Document from "../models/documentSchema.js";
import Message from "../models/messageSchema.js";

// Helper: Validate selected documents
const validateDocuments = async (documentIds, userId) => {
    if (!Array.isArray(documentIds)) {
        return null;
    }

    if (documentIds.some(id => !mongoose.isValidObjectId(id))) {
        return null;
    }

    const uniqueIds = [...new Set(documentIds.map(String))];

    const documents = await Document.find({
        _id: { $in: uniqueIds },
        userId,
        status: "ready"
    }).select("_id");

    // Ensure every requested document belongs to the user and has completed processing.
    if (documents.length !== uniqueIds.length) {
        return null;
    }

    return documents.map(document => document._id);
};


// Create conversation, POST /api/conversations/
export const createConversation = async (req, res) => {
    try {
        const { title, documentIds = [] } = req.body;

        if (!Array.isArray(documentIds)) {
            return res.status(400).json({
                success: false,
                message: "DocumentIds must be an array."
            });
        }

        if (title && (typeof title !== "string" || title.trim().length > 100)) {
            return res.status(400).json({
                success: false,
                message: "Conversation title must be 100 characters or fewer."
            });
        }

        const validDocumentIds = await validateDocuments(
            documentIds,
            req.userId
        );

        if (!validDocumentIds) {
            return res.status(400).json({
                success: false,
                message: "One or more selected documents are invalid or not ready."
            });
        }

        const conversation = await Conversation.create({
            userId: req.userId,
            title: title?.trim() || "New Conversation",
            documentIds: validDocumentIds
        });

        return res.status(201).json({
            success: true,
            message: "Conversation created successfully.",
            conversation
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Get all conversations, GET /api/conversations/
export const getConversations = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);

        const limit = Math.min(
            50,
            Math.max(1, Number(req.query.limit) || 20)
        );

        // Base filter: only conversations owned by logged-in user
        const filter = {
            userId: req.userId
        };

        // Optional document-specific filtering
        if (req.query.documentId) {
            if (!mongoose.isValidObjectId(req.query.documentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid document ID."
                });
            }

            // Find conversations containing this document ID
            filter.documentIds = new mongoose.Types.ObjectId(
                req.query.documentId
            );
        }

        const [conversations, totalConversations] =
            await Promise.all([
                Conversation.find(filter)
                    .populate({
                        path: "documentIds",
                        select: "originalName status"
                    })
                    .sort({ lastMessageAt: -1, createdAt: -1 })
                    .skip((page - 1) * limit)
                    .limit(limit)
                    .lean(),

                Conversation.countDocuments(filter)
            ]);

        return res.status(200).json({
            success: true,
            conversations,

            pagination: {
                page,
                limit,
                totalConversations,
                totalPages: Math.ceil(totalConversations / limit)
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get single conversation, GET /api/conversations/:conversationId
export const getConversation = async (req, res) => {
    const { conversationId } = req.params;

    if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid conversation ID."
        });
    }

    const conversation = await Conversation.findOne({
        _id: conversationId,
        userId: req.userId
    })
        .populate("documentIds", "originalName status mimeType")
        .lean();

    if (!conversation) {
        return res.status(404).json({
            success: false,
            message: "Conversation not found."
        });
    }

    return res.status(200).json({
        success: true,
        conversation
    });
};


// Rename conversation, PATCH /api/conversations/:conversationId/title
export const renameConversation = async (req, res) => {
    const { conversationId } = req.params;
    const { title } = req.body;

    if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid conversation ID."
        });
    }

    if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 100
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide a valid title of at most 100 characters."
        });
    }

    const conversation = await Conversation.findOneAndUpdate(
        {
            _id: conversationId,
            userId: req.userId
        },
        {
            $set: {
                title: title.trim()
            }
        },
        {
            returnDocument: 'after',
            runValidators: true
        }
    );

    if (!conversation) {
        return res.status(404).json({
            success: false,
            message: "Conversation not found."
        });
    }

    return res.status(200).json({
        success: true,
        message: "Conversation renamed successfully.",
        conversation
    });
};


// Update selected documents, PATCH /api/conversations/:conversationId/documents
export const updateConversationDocuments = async (req, res) => {
    const { conversationId } = req.params;
    const { documentIds } = req.body;

    if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid conversation ID."
        });
    }

    if (!Array.isArray(documentIds)) {
        return res.status(400).json({
            success: false,
            message: "documentIds must be an array."
        });
    }

    const validDocumentIds = await validateDocuments(
        documentIds,
        req.userId
    );

    if (!validDocumentIds) {
        return res.status(400).json({
            success: false,
            message: "One or more selected documents are invalid or not ready."
        });
    }

    const conversation = await Conversation.findOneAndUpdate(
        {
            _id: conversationId,
            userId: req.userId
        },
        {
            $set: {
                documentIds: validDocumentIds
            }
        },
        {
            returnDocument: 'after',
            runValidators: true
        }
    );

    if (!conversation) {
        return res.status(404).json({
            success: false,
            message: "Conversation not found."
        });
    }

    return res.status(200).json({
        success: true,
        message: "Selected documents updated successfully.",
        conversation
    });
};


// Delete conversation and all its messages, DELETE /api/conversations/:conversationId
export const deleteConversation = async (req, res) => {
    const { conversationId } = req.params;

    if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid conversation ID."
        });
    }

    const conversation = await Conversation.findOne({
        _id: conversationId,
        userId: req.userId
    });

    if (!conversation) {
        return res.status(404).json({
            success: false,
            message: "Conversation not found."
        });
    }

    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {

            // Delete all messages in this conversation
            await Message.deleteMany({
                conversationId: conversation._id,
                userId: req.userId
            }).session(session);

            // Delete conversation
            await Conversation.deleteOne({
                _id: conversation._id,
                userId: req.userId
            }).session(session);

        });

        return res.status(200).json({
            success: true,
            message: "Conversation deleted successfully."
        });

    } finally {
        await session.endSession();
    }
};