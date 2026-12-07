import express from 'express';
import { getQuizzes, getQuizById, submitQuiz, getQuizResults, deleteQuiz } from '../controllers/quizController.js';
import { hasToken } from '../middleware/authMiddleware.js';

const quizRoute = express.Router();

// All routes are protected
quizRoute.use(hasToken);

quizRoute.get('/:documentId', getQuizzes);
quizRoute.get('/quiz/:id', getQuizById);
quizRoute.post('/:id/submit', submitQuiz);
quizRoute.get('/:id/results', getQuizResults);
quizRoute.delete('/:id', deleteQuiz);

export default quizRoute;