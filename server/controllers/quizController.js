import Quiz from "../models/quizSchema.js";

// Get all quizzes for a document, GET /api/quizzes/:documentId
export const getQuizzes = async (req, res) => {
    try {
        const quizzes = await Quiz.find({
            userId: req.userId,
            documentId: req.params.documentId,
        })
            .populate("documentId", "originalName")
            .sort({ createdAt: -1 });

        // get document question difficulty
        const formattedResult = quizzes.map((docQuiz) => {
            return {
                difficulty: docQuiz.questions[0].difficulty,
                quizzes: docQuiz
            }
        })

        return res.status(200).json({
            success: true,
            count: quizzes.length,
            // difficulty: quizzes[0].questions[0].difficulty,
            data: formattedResult
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Get a single quiz by ID, GET /api/quizzes/quiz/:id
export const getQuizById = async (req, res) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: quiz,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Submit quiz answers, POST /api/quizzes/:id/submit
export const submitQuiz = async (req, res) => {
    try {
        const { answers } = req.body;
        if (!Array.isArray(answers)) {
            return res.status(400).json({
                success: false,
                error: "Please provide answers array"
            });
        }

        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }

        if (quiz.completedAt) {
            return res.status(400).json({
                success: false,
                error: "Quiz already completed"
            });
        }

        // Process answers
        let correctCount = 0;
        const userAnswers = [];

        answers.forEach((answer) => {
            const { questionIndex, selectedAnswer } = answer;

            if (questionIndex < quiz.questions.length) {
                const question = quiz.questions[questionIndex];
                const isCorrect = question.correctAnswerIndex === (Number(selectedAnswer));

                if (isCorrect) correctCount++;

                userAnswers.push({
                    questionIndex,
                    selectedAnswer,
                    isCorrect,
                    answeredAt: new Date(),
                });
            }
        });

        // Calculate score
        const score = Math.round((correctCount / quiz.totalQuestions) * 100);

        // Update quiz
        quiz.userAnswers = userAnswers;
        quiz.score = score;
        quiz.completedAt = new Date();

        await quiz.save();

        return res.status(200).json({
            success: true,
            data: {
                quizId: quiz._id,
                score,
                correctCount,
                totalQuestions: quiz.totalQuestions,
                percentage: score,
                userAnswers,
            },
            message: "Quiz submitted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Get quiz results, GET /api/quizzes/:id/results
export const getQuizResults = async (req, res) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.userId,
        }).populate("documentId", "originalName");

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found"
            });
        }

        if (!quiz.completedAt) {
            return res.status(400).json({
                success: false,
                error: "Quiz not completed yet"
            });
        }

        // Build detailed results
        const detailedResults = quiz.questions.map((question, index) => {
            const userAnswer = quiz.userAnswers.find(
                (a) => a.questionIndex === index
            );

            return {
                questionIndex: index,
                question: question.question,
                options: question.options,
                correctAnswer: question.correctAnswerIndex,
                selectedAnswer: userAnswer?.selectedAnswer || null,
                isCorrect: userAnswer?.isCorrect || false,
                explanation: question.explanation,
            };
        });

        return res.status(200).json({
            success: true,
            data: {
                quiz: {
                    id: quiz._id,
                    title: quiz.title,
                    document: quiz.documentId,
                    score: quiz.score,
                    totalQuestions: quiz.totalQuestions,
                    completedAt: quiz.completedAt,
                },
                results: detailedResults,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Delete quiz, DELETE /api/quizzes/:id
export const deleteQuiz = async (req, res) => {
    try {
        const quiz = await Quiz.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                error: "Quiz not found",
                statusCode: 404,
            });
        }

        await quiz.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Quiz deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}