import express from 'express'
import cors from 'cors'
// import path from 'path'
import dotenv from 'dotenv/config'
// import { fileURLToPath } from 'url'
import { dbConnect } from './config/dbConnect.js';
import authRoute from './routes/authRoute.js'
import documentRoute from './routes/documentRoute.js'
import flashcardRoute from './routes/flashcardRoute.js'
import aiRoute from './routes/aiRoute.js'
import conversationRoute from './routes/conversationRoute.js'
import quizRoute from './routes/quizRoute.js'
import progressRoute from './routes/progressRoutes.js'

// ES6 module __dirname alternative
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

const app = express();

// CORS middleware
app.use(
    cors({
        origin: "*",
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static folder for uploads
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoute);
app.use('/api/documents', documentRoute);
app.use('/api/flashcards', flashcardRoute);
app.use('/api/ai', aiRoute);
app.use("/api/conversations", conversationRoute);
app.use("/api/quizzes", quizRoute);
app.use('/api/progress', progressRoute);

dbConnect();
// start server
const port = process.env.PORT || 8000;
app.listen(port, () => {
    console.log(`Server running on port: ${port}`);
});