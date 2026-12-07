import { getGeminiClient } from "../config/gemini.js";

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL_NAME || "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;

// Number of texts sent in one embedding request
const BATCH_SIZE = 16;

// Normalize a vector to unit length
const normalizeEmbedding = (values) => {
    if (
        !Array.isArray(values) ||
        values.length !== EMBEDDING_DIMENSIONS
    ) {
        throw new Error("Invalid embedding dimensions returned by Gemini.");
    }

    if (!values.every(Number.isFinite)) {
        throw new Error("Gemini returned an invalid embedding value.");
    }

    const magnitude = Math.sqrt(
        values.reduce((sum, value) => sum + value * value, 0)
    );

    if (magnitude === 0) {
        throw new Error("Cannot normalize a zero-length embedding.");
    }

    return values.map(value => value / magnitude);
};


// Generate embeddings for multiple texts
export const generateEmbeddings = async (
    texts,
    taskType = "RETRIEVAL_DOCUMENT"
) => {
    if (!Array.isArray(texts) || texts.length === 0) {
        throw new Error("Please provide at least one text to embed.");
    }

    if (!texts.every(text => typeof text === "string" && text.trim())) {
        throw new Error("All embedding inputs must be non-empty strings.");
    }

    const ai = getGeminiClient();

    const allEmbeddings = [];

    // Process texts in smaller batches
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
        const batch = texts.slice(i, i + BATCH_SIZE);

        const response = await ai.models.embedContent({
            model: EMBEDDING_MODEL,

            // The SDK supports multiple input contents.
            contents: batch,

            config: {
                taskType,
                outputDimensionality: EMBEDDING_DIMENSIONS
            }
        });

        const embeddings = response.embeddings;

        if (!embeddings || embeddings.length !== batch.length) {
            throw new Error(
                "Gemini returned an unexpected number of embeddings."
            );
        }

        // Validate and normalize every returned vector
        for (const item of embeddings) {
            if (!item.values) {
                throw new Error("Gemini returned an empty embedding.");
            }

            allEmbeddings.push(
                normalizeEmbedding(item.values)
            );
        }
    }

    return allEmbeddings;
};


// Generate embedding for one text
export const generateEmbedding = async (
    text,
    taskType = "RETRIEVAL_QUERY"
) => {
    const embeddings = await generateEmbeddings(
        [text],
        taskType
    );

    return embeddings[0];
};