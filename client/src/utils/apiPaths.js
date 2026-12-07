export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8001";

export const API_PATHS = {
    AUTH: {
        REGISTER: "/api/auth/register",
        VERIFY: "/api/auth/verify",
        LOGIN: "/api/auth/login",
        LOGOUT: "/api/auth/logout",
        GET_PROFILE: "/api/auth/profile",
        UPDATE_PROFILE: "/api/auth/profile",
        CHANGE_PASSWORD: "/api/auth/change-password",
        UPLOAD_PROFILE_IMAGE: "/api/auth/profile/image"
    },

    DOCUMENTS: {
        UPLOAD: "/api/documents/upload",
        GET_DOCUMENTS: "/api/documents",
        GET_DOCUMENT_BY_ID: (id) => `/api/documents/${id}`,
        UPDATE_DOCUMENT: (id) => `/api/documents/${id}`,
        DELETE_DOCUMENT: (id) => `/api/documents/${id}`,
        GET_DOCUMENT_FILE_URL: (documentId) => `/api/documents/${documentId}/file-url`
    },

    AI: {
        // GENERATE_FLASHCARDS: "/api/ai/generate-flashcards",
        GENERATE_FLASHCARDS: (documentId) => `/api/ai/documents/${documentId}/flashcards`,
        GENERATE_QUIZ: (documentId) => `/api/ai/documents/${documentId}/quiz`,
        GENERATE_SUMMARY: (documentId) => `/api/ai/documents/${documentId}/summary`,
        GET_DOCUMENT_SUMMARY: (documentId) => `/api/ai/documents/${documentId}/get-summary`,
        EXPLAIN_CONCEPT: "/api/ai/explain-concept",
        // GET_CHAT_HISTORY: (documentId) => `/api/ai/chat-history/${documentId}`,
    },

    CONVERSATIONS: {
        CREATE_CONVERSATION: "/api/conversations",
        GET_ALL_CONVERSATIONS: "/api/conversations",
        GET_CONVERSATION_MESSAGES: (conversationId) => `/api/conversations/${conversationId}/messages`,
        SEND_MESSAGE: (conversationId) => `/api/conversations/${conversationId}/messages`,
        RENAME_CONVERSATION: (conversationId) => `/api/conversations/${conversationId}/title`,
        UPDATE_SELECTED_DOCUMENTS: (conversationId) => `/api/conversations/${conversationId}/documents`,
        GET_CONVERSATION: (conversationId) => `/api/conversations/${conversationId}`,
        DELETE_CONVERSATION: (conversationId) => `/api/conversations/${conversationId}`
    },

    FLASHCARDS: {
        GET_ALL_FLASHCARD_SETS: "/api/flashcards",
        GET_FLASHCARDS_FOR_DOC: (documentId) => `/api/flashcards/${documentId}`,
        GET_FLASHCARDSET: (cardId) => `/api/flashcards/flashcard/${cardId}`,
        REVIEW_FLASHCARD: (cardId) => `/api/flashcards/${cardId}/review`,
        TOGGLE_STAR: (cardId) => `/api/flashcards/${cardId}/star`,
        DELETE_FLASHCARD_SET: (id) => `/api/flashcards/${id}`,
    },

    QUIZZES: {
        GET_QUIZZES_FOR_DOC: (documentId) => `/api/quizzes/${documentId}`,
        GET_QUIZ_BY_ID: (id) => `/api/quizzes/quiz/${id}`,
        SUBMIT_QUIZ: (id) => `/api/quizzes/${id}/submit`,
        GET_QUIZ_RESULTS: (id) => `/api/quizzes/${id}/results`,
        DELETE_QUIZ: (id) => `/api/quizzes/${id}`,
    },

    PROGRESS: {
        GET_DASHBOARD: "/api/progress/dashboard",
    },
};