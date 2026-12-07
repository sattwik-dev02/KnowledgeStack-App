import express from "express";

import { generateSummary, generateQuiz, generateFlashcards, explainConcept, getDocumentSummary } from "../controllers/aiController.js";

import { hasToken } from "../middleware/authMiddleware.js";

const aiRoute = express.Router();

// All AI endpoints require authentication
aiRoute.use(hasToken);

// Generate document summary
aiRoute.post("/documents/:documentId/summary", generateSummary);

// Retrieve saved document summary
aiRoute.get("/documents/:documentId/get-summary", getDocumentSummary);

// Generate MCQ quiz
aiRoute.post("/documents/:documentId/quiz", generateQuiz);

// Generate flashcards
aiRoute.post("/documents/:documentId/flashcards", generateFlashcards);

// Explain a concept using selected documents
aiRoute.post("/explain-concept", explainConcept);

export default aiRoute;