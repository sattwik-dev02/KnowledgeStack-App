import axiosInstance from '../utils/axiosInstance';
import { API_PATHS } from '../utils/apiPaths';

const generateFlashcards = async (documentId, options) => {
    try {
        const response = await axiosInstance.post(
            API_PATHS.AI.GENERATE_FLASHCARDS(documentId),
            { ...options }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to generate flashcards' };
    }
};

const generateQuiz = async (documentId, options) => {
    try {
        const response = await axiosInstance.post(
            API_PATHS.AI.GENERATE_QUIZ(documentId),
            { ...options }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to generate quiz' };
    }
};

const generateSummary = async (documentId) => {
    try {
        const response = await axiosInstance.post(
            API_PATHS.AI.GENERATE_SUMMARY(documentId));
        return response.data?.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to generate summary' };
    }
};

const getDocumentSummary = async (documentId) => {
    try {
        const response = await axiosInstance.get(API_PATHS.AI.GET_DOCUMENT_SUMMARY(documentId));

        return response.data?.data;
    } catch (error) {
        throw error.response?.data || {
            message: "Failed to retrieve saved AI content."
        };
    }
};

const explainConcept = async (concept, documentIds) => {
    try {
        const response = await axiosInstance.post(
            API_PATHS.AI.EXPLAIN_CONCEPT,
            { concept, documentIds }
        );
        return response.data?.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to explain concept' };
    }
};

const aiService = {
    generateFlashcards,
    generateQuiz,
    generateSummary,
    getDocumentSummary,
    explainConcept
};

export default aiService;