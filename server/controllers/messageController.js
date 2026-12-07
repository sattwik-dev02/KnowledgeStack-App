import mongoose from "mongoose";

import Conversation from "../models/conversationSchema.js";
import Document from "../models/documentSchema.js";
import Message from "../models/messageSchema.js";
import { answerQuestion } from "../services/ragService.js";

// Get messages of a conversation, GET /api/conversations/:conversationId/messages
export const getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;

        if (!mongoose.isValidObjectId(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        // Verify conversation ownership
        const conversation = await Conversation.findOne({
            _id: conversationId,
            userId: req.userId
        }).select("_id");

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found."
            });
        }

        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

        const filter = {
            conversationId: conversation._id,
            userId: req.userId
        };

        // Fetch messages in chronological order
        const messages = await Message.find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        // Reverse so that the returned page is oldest-to-newest
        messages.reverse();

        const totalMessages = await Message.countDocuments(filter);

        return res.status(200).json({
            success: true,
            messages,
            pagination: {
                page,
                limit,
                totalMessages,
                totalPages: Math.ceil(totalMessages / limit)
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Send message and generate AI response, POST /api/conversations/:conversationId/messages
export const sendMessage = async (req, res) => {
    const { conversationId } = req.params;
    const { question } = req.body;

    if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid conversation ID."
        });
    }

    if (
        typeof question !== "string" ||
        !question.trim() ||
        question.trim().length > 6000
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid question (maximum 6000 characters)."
        });
    }

    // Find conversation and verify ownership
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

    // Make sure at least one document is selected
    if (!conversation.documentIds.length) {
        return res.status(400).json({
            success: false,
            message: "Please select at least one document before asking questions."
        });
    }

    // Check that all selected documents are still available
    const readyDocuments = await Document.find({
        _id: { $in: conversation.documentIds },
        userId: req.userId,
        status: "ready"
    }).select("_id");

    if (readyDocuments.length !== conversation.documentIds.length) {
        return res.status(400).json({
            success: false,
            message: "One or more selected documents are not available. Please update your document selection."
        });
    }

    // Save user message
    const userMessage = await Message.create({
        userId: req.userId,
        conversationId: conversation._id,
        role: "user",
        content: question.trim()
    });

    try {
        // Run the RAG pipeline
        const ragResult = await answerQuestion({
            question: question.trim(),
            userId: req.userId,
            documentIds: readyDocuments.map(doc => doc._id)
        });

        if (
            !ragResult ||
            typeof ragResult.answer !== "string" ||
            !ragResult.answer.trim()
        ) {
            throw new Error("AI returned an invalid response.");
        }

        // Save assistant response and retrieved sources
        const assistantMessage = await Message.create({
            userId: req.userId,
            conversationId: conversation._id,
            role: "assistant",
            content: ragResult.answer,
            sources: ragResult.sources || [],
            retrievalDocumentIds: readyDocuments.map(doc => doc._id)
        });

        // Update conversation activity time
        await Conversation.updateOne(
            {
                _id: conversation._id,
                userId: req.userId
            },
            {
                $set: {
                    lastMessageAt: new Date()
                }
            }
        );

        return res.status(200).json({
            success: true,
            userMessage,
            assistantMessage
        });

    } catch (error) {
        // The user's question has already been saved.
        // Allow the frontend to display it and show a retry option.

        error.statusCode = 502;
        throw error;
    }
};