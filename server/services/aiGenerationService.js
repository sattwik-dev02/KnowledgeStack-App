import { generateAIResponse } from "./ai/aiProviderService.js";

// =============================================
// STEP 1: Estimate input tokens locally
// =============================================

// This is a rough routing estimate, not an
// exact count for Groq or Cloudflare.
const estimateInputTokens = ({
    systemInstruction,
    prompt,
    responseJsonSchema
}) => {
    const inputParts = [
        systemInstruction || "",
        prompt || "",
        responseJsonSchema ? JSON.stringify(responseJsonSchema) : ""
    ];

    const inputText = inputParts.join("\n\n");

    // Conservative character-based approximation.
    return Math.ceil(inputText.length / 3.5);
};

// =============================================
// STEP 2: Generate AI Content
// =============================================

export const generateAIContent = async ({
    systemInstruction,
    prompt,
    responseJsonSchema = null,
    temperature = 0.4,
    maxOutputTokens = 4096
}) => {
    if (!prompt || typeof prompt !== "string") {
        throw new Error("A valid AI prompt is required.");
    }

    // -----------------------------------------
    // Estimate prompt size
    // -----------------------------------------

    const estimatedInputTokens = estimateInputTokens({
        systemInstruction,
        prompt,
        responseJsonSchema
    });

    console.log("Estimated routing input tokens:", estimatedInputTokens);

    // -----------------------------------------
    // Send request to central provider service
    // -----------------------------------------

    const result = await generateAIResponse({
        systemInstruction,
        prompt,
        responseJsonSchema,
        temperature,
        maxOutputTokens,
        estimatedInputTokens
    });

    // -----------------------------------------
    // Log provider information
    // -----------------------------------------

    console.log("AI Provider:", result.provider);
    console.log("AI Model:", result.model);

    // -----------------------------------------
    // Return generated content
    // -----------------------------------------

    if (responseJsonSchema) {
        // Both adapters normally return parsed objects.
        // This also protects against string responses.
        if (typeof result.content === "string") {
            try {
                return JSON.parse(result.content);
            } catch {
                throw new Error(`${result.provider} returned invalid JSON.`);
            }
        }

        if (
            !result.content ||
            typeof result.content !== "object" ||
            Array.isArray(result.content)
        ) {
            throw new Error(
                `${result.provider} returned an invalid structured response.`
            );
        }

        return result.content;
    }

    if (typeof result.content !== "string" || !result.content.trim()) {
        throw new Error(`${result.provider} returned an empty response.`);
    }

    return result.content.trim();
}