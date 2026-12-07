import { GoogleGenAI } from "@google/genai";

let geminiClient = null;

export const getGeminiClient = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error(
            "GEMINI_API_KEY is missing from the server environment."
        );
    }

    // Initialize the client only once
    if (!geminiClient) {
        geminiClient = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });
    }

    return geminiClient;
}