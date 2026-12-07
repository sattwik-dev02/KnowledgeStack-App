import axiosInstance from '../utils/axiosInstance';
import { API_PATHS } from '../utils/apiPaths';

const createConversation = async (conversationData = {}) => {
    try {
        const response = await axiosInstance.post(
            API_PATHS.CONVERSATIONS.CREATE_CONVERSATION,
            conversationData
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to create conversation' };
    }
};

const getAllConversations = async (params = {}) => {
    try {
        const response = await axiosInstance.get(
            API_PATHS.CONVERSATIONS.GET_ALL_CONVERSATIONS,
            { params }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to fetch conversations' };
    }
};

const getConversation = async (conversationId) => {
    try {
        const response = await axiosInstance.get(
            API_PATHS.CONVERSATIONS.GET_CONVERSATION(conversationId)
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to fetch conversation' };
    }
};

const getConversationMessages = async (conversationId, params = {}) => {
    try {
        const response = await axiosInstance.get(
            API_PATHS.CONVERSATIONS.GET_CONVERSATION_MESSAGES(conversationId),
            { params }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to fetch conversation messages' };
    }
};

const sendMessage = async (conversationId, question) => {
    try {
        const response = await axiosInstance.post(
            API_PATHS.CONVERSATIONS.SEND_MESSAGE(conversationId),
            { question }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to send message' };
    }
};

const renameConversation = async (conversationId, title) => {
    try {
        const response = await axiosInstance.patch(
            API_PATHS.CONVERSATIONS.RENAME_CONVERSATION(conversationId),
            { title }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to rename conversation' };
    }
};

const updateSelectedDocuments = async (conversationId, documentIds) => {
    try {
        const response = await axiosInstance.patch(
            API_PATHS.CONVERSATIONS.UPDATE_SELECTED_DOCUMENTS(conversationId),
            { documentIds }
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to update selected documents' };
    }
};

const deleteConversation = async (conversationId) => {
    try {
        const response = await axiosInstance.delete(
            API_PATHS.CONVERSATIONS.DELETE_CONVERSATION(conversationId)
        );
        return response.data;
    } catch (error) {
        throw error.response?.data || { message: 'Failed to delete conversation' };
    }
};

const conversationService = {
    createConversation,
    getAllConversations,
    getConversation,
    getConversationMessages,
    sendMessage,
    renameConversation,
    updateSelectedDocuments,
    deleteConversation,
};

export default conversationService;
