import mongoose from "mongoose";
import Flashcard from "../models/flashcardSchema.js"

// Get all flashcards for a document, GET /api/flashcards/:documentId
export const getFlashcards = async (req, res) => {
    try {
        const flashcards = await Flashcard.find({ userId: req.userId, documentId: req.params.documentId }).populate('documentId', 'originalName').sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: flashcards.length,
            data: flashcards
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Get flashcard set by id, GET /api/flashcards/flashcard/:cardId
export const getFlashcardSet = async (req, res) => {
    try {
        const { cardId } = req.params;

        if (!mongoose.isValidObjectId(cardId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid flashcard ID."
            });
        }
        const flashcards = await Flashcard.find({ _id: cardId, userId: req.userId }).populate('documentId', 'originalName');

        if (!flashcards) {
            return res.status(404).json({
                success: false,
                message: "Flashcard not found"
            });
        }

        return res.status(200).json({
            success: true,
            count: flashcards.length,
            data: flashcards
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Get all flashcard sets for a user, GET /api/flashcards
export const getAllFlashcardSets = async (req, res) => {
    try {
        const flashcardSets = await Flashcard.find({ userId: req.userId }).populate('documentId', 'originalName').sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: flashcardSets.length,
            data: flashcardSets
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Mark flashcard as reviewed, POST /api/flashcards/:cardId/review
export const reviewFlashcard = async (req, res) => {
    try {
        const flashcardSet = await Flashcard.findOne({
            'cards._id': req.params.cardId,
            userId: req.userId
        });

        if (!flashcardSet) {
            return res.status(404).json({
                success: false,
                error: "Flashcard set or card not found"
            });
        }

        const cardIndex = flashcardSet.cards.findIndex(card => card._id.toString() === req.params.cardId);

        if (cardIndex === -1) {
            return res.status(404).json({
                success: false,
                error: "Card not found in set"
            })
        }

        // Update review info
        flashcardSet.cards[cardIndex].lastReviewed = new Date();
        flashcardSet.cards[cardIndex].reviewCount += 1;

        await flashcardSet.save();

        return res.status(200).json({
            success: true,
            data: flashcardSet,
            message: "Flashcard reviewed successfully"
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Toggle star/favorite on flashcard. PUT /api/flashcards/:cardId/star
export const toggleStarFlashcard = async (req, res) => {
    try {
        const flashcardSet = await Flashcard.findOne({
            'cards._id': req.params.cardId,
            userId: req.userId
        });

        if (!flashcardSet) {
            return res.status(404).json({
                success: false,
                error: 'Flashcard set or card not found'
            });
        }

        const cardIndex = flashcardSet.cards.findIndex(card => card._id.toString() === req.params.cardId);

        if (cardIndex === -1) {
            return res.status(404).json({
                success: false,
                error: 'Card not found in set'
            });
        }

        // Toggle star
        flashcardSet.cards[cardIndex].isStarred = !flashcardSet.cards[cardIndex].isStarred;

        await flashcardSet.save();

        return res.status(200).json({
            success: true,
            data: flashcardSet,
            message: `Flashcard ${flashcardSet.cards[cardIndex].isStarred ? 'starred' : 'unstarred'}`
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Delete flashcard set, DELETE /api/flashcards/:id
export const deleteFlashcardSet = async (req, res) => {
    try {
        const flashcardSet = await Flashcard.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!flashcardSet) {
            return res.status(404).json({
                success: false,
                error: 'Flashcard set not found'
            });
        }

        await flashcardSet.deleteOne();

        return res.status(200).json({
            success: true,
            message: 'Flashcard set deleted successfully'
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}