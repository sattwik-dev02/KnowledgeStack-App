import express from "express";

import { createConversation, getConversations, getConversation, renameConversation, updateConversationDocuments, deleteConversation } from "../controllers/conversationController.js";
import { hasToken } from "../middleware/authMiddleware.js";
import { getMessages, sendMessage } from "../controllers/messageController.js";

const conversationRoute = express.Router();

// All routes are protected
conversationRoute.use(hasToken);

// Create new conversation
conversationRoute.post("/", createConversation);
// Get all conversations
conversationRoute.get("/", getConversations);
// Get messages of a conversation
conversationRoute.get("/:conversationId/messages", getMessages);
// Send message and generate AI response
conversationRoute.post("/:conversationId/messages", sendMessage);
// Rename conversation
conversationRoute.patch("/:conversationId/title", renameConversation);
// Update selected documents
conversationRoute.patch("/:conversationId/documents", updateConversationDocuments);
// Get specific conversation
conversationRoute.get("/:conversationId", getConversation);
// Delete conversation
conversationRoute.delete("/:conversationId", deleteConversation);

export default conversationRoute;