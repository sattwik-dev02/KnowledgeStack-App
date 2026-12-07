import express from 'express';
import { getDashboard } from '../controllers/progressController.js';
import { hasToken } from '../middleware/authMiddleware.js';

const progressRoute = express.Router();

progressRoute.use(hasToken);

progressRoute.get('/dashboard', getDashboard);

export default progressRoute;