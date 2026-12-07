import express from "express";
import { hasToken } from "../middleware/authMiddleware.js";
import { deleteFlashcardSet, getAllFlashcardSets, getFlashcards, getFlashcardSet, reviewFlashcard, toggleStarFlashcard } from "../controllers/flashcardController.js";

const flashcardRoute = express.Router();

// All routes are protected
flashcardRoute.use(hasToken);

flashcardRoute.get('/', getAllFlashcardSets);
flashcardRoute.get('/:documentId', getFlashcards);
flashcardRoute.get('/flashcard/:cardId', getFlashcardSet);
flashcardRoute.post('/:cardId/review', reviewFlashcard);
flashcardRoute.put('/:cardId/star', toggleStarFlashcard);
flashcardRoute.delete('/:id', deleteFlashcardSet);

export default flashcardRoute;