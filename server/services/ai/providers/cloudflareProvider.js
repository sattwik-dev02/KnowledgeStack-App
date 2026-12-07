import OpenAI from "openai";

// =============================================
// STEP 1: Cloudflare Configuration
// =============================================

const CLOUDFLARE_MODEL = process.env.CLOUDFLARE_MODEL || "@cf/google/gemma-4-26b-a4b-it";
const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const CLOUDFLARE_TIMEOUT = Number(process.env.CLOUDFLARE_TIMEOUT_MS || 90000);
const CLOUDFLARE_BASE_URL = CLOUDFLARE_ACCOUNT_ID
    ? `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/v1`
    : null;

// =============================================
// STEP 2: Initialize Cloudflare Client
// =============================================

let cloudflareClient = null;

const getCloudflareClient = () => {
    if (!process.env.CLOUDFLARE_API_TOKEN) {
        const error = new Error("CLOUDFLARE_API_TOKEN is missing.");

        error.code = "MISSING_API_KEY";
        error.provider = "cloudflare";

        throw error;
    }

    if (!CLOUDFLARE_ACCOUNT_ID) {
        const error = new Error("CLOUDFLARE_ACCOUNT_ID is missing.");

        error.code = "MISSING_ACCOUNT_ID";
        error.provider = "cloudflare";

        throw error;
    }

    if (!cloudflareClient) {
        cloudflareClient = new OpenAI({
            apiKey: process.env.CLOUDFLARE_API_TOKEN,
            baseURL: CLOUDFLARE_BASE_URL,
            // Central provider service will manage retries.
            maxRetries: 0,
            timeout: CLOUDFLARE_TIMEOUT
        });
    }

    return cloudflareClient;
};

// =============================================
// STEP 3: Normalize Cloudflare Errors
// =============================================

const createProviderError = (error) => {
    const providerError = new Error(`Cloudflare generation failed: ${error.message}`, { cause: error });

    providerError.name = "AIProviderError";
    providerError.provider = "cloudflare";
    providerError.status = error.status ?? null;
    providerError.code = error.code ?? null;
    providerError.headers = error.headers ?? null;

    const retryAfter = error.headers?.get?.("retry-after");

    providerError.retryAfter = retryAfter ? Number(retryAfter) : null;
    providerError.isRetryable =
        [408, 409, 429, 500, 502, 503, 504].includes(providerError.status) ||
        ["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "EAI_AGAIN"].includes(providerError.code);

    return providerError;
};

// =============================================
// STEP 4: Generate AI Content Using Cloudflare
// =============================================

export const generateCloudflareContent = async ({
    systemInstruction,
    prompt,
    responseJsonSchema = null,
    temperature = 0.4,
    maxOutputTokens = 4096,
    enableThinking = true
}) => {
    // -----------------------------------------
    // Validate input
    // -----------------------------------------

    if (!prompt || typeof prompt !== "string") {
        throw new Error("A valid AI prompt is required.");
    }

    const client = getCloudflareClient();

    // -----------------------------------------
    // Prepare messages
    // -----------------------------------------

    const messages = [];

    if (systemInstruction && typeof systemInstruction === "string") {
        messages.push({
            role: "system",
            content: systemInstruction
        });
    }

    messages.push({
        role: "user",
        content: prompt
    });

    // -----------------------------------------
    // Prepare API request
    // -----------------------------------------

    const request = {
        model: CLOUDFLARE_MODEL,
        messages,
        temperature,
        max_completion_tokens: maxOutputTokens,
        stream: false,
        // Explicitly enable Gemma 4 thinking mode.
        chat_template_kwargs: {
            enable_thinking: enableThinking
        }
    };

    // -----------------------------------------
    // Configure structured JSON output
    // -----------------------------------------

    if (responseJsonSchema) {
        request.response_format = {
            type: "json_schema",
            json_schema: {
                name: "knowledge_stack_response",
                // Keep strict false for initial compatibility.
                // Application-level schema validation remains
                // necessary after generation.
                strict: false,
                schema: responseJsonSchema
            }
        };
    }

    // -----------------------------------------
    // Send request to Cloudflare
    // -----------------------------------------

    let response;
    const startTime = Date.now();

    try {
        console.log("Generating response using Cloudflare...");
        console.log("Model:", CLOUDFLARE_MODEL);

        response = await client.chat.completions.create(request);

        console.log("Cloudflare generation completed.");
        console.log("Generation duration:", `${Date.now() - startTime} ms`);
    } catch (error) {
        console.error("Cloudflare API error:", {
            status: error.status,
            code: error.code,
            message: error.message
        });

        throw createProviderError(error);
    }

    // -----------------------------------------
    // Extract generated response
    // -----------------------------------------

    const choice = response.choices?.[0];
    const message = choice?.message;

    let generatedText = message?.content;

    // Support string and text-part responses.
    if (Array.isArray(generatedText)) {
        generatedText = generatedText.map(part => part.text || "").join("");
    }

    if (choice?.finish_reason === "length") {
        const error = new Error(`Cloudflare response reached the output limit of ${maxOutputTokens} tokens.`);

        error.name = "AIProviderOutputError";
        error.provider = "cloudflare";
        error.code = "OUTPUT_TRUNCATED";

        // This is not an HTTP provider failure.
        error.status = null;

        // Don't automatically switch providers
        // just because the output limit was too small.
        error.isRetryable = false;

        // Preserve diagnostic information.
        error.finishReason = choice.finish_reason;
        error.usage = response.usage ?? null;

        throw error;
    }

    if (typeof generatedText !== "string" || !generatedText.trim()) {
        const error = new Error(message?.refusal || "Cloudflare returned an empty AI response.");

        error.name = "AIProviderOutputError";
        error.provider = "cloudflare";
        error.code = "EMPTY_RESPONSE";
        error.status = 502;
        error.isRetryable = true;

        throw error;
    }

    // -----------------------------------------
    // Parse structured JSON if requested
    // -----------------------------------------

    let content = generatedText.trim();

    if (responseJsonSchema) {
        try {
            content = JSON.parse(generatedText);
        } catch (error) {
            const parsingError = new Error("Cloudflare returned invalid JSON.");

            parsingError.name = "AIProviderOutputError";
            parsingError.provider = "cloudflare";
            parsingError.code = "INVALID_JSON";
            parsingError.status = 502;
            parsingError.isRetryable = true;

            throw parsingError;
        }
    }

    // -----------------------------------------
    // Normalize token usage
    // -----------------------------------------

    const usage = response.usage
        ? {
            inputTokens: response.usage.prompt_tokens ?? null,
            outputTokens: response.usage.completion_tokens ?? null,
            totalTokens: response.usage.total_tokens ?? null,
            reasoningTokens: response.usage.completion_tokens_details?.reasoning_tokens ?? null,
            cachedInputTokens: response.usage.prompt_tokens_details?.cached_tokens ?? null
        }
        : null;

    // -----------------------------------------
    // Return normalized response
    // -----------------------------------------

    return {
        content,
        provider: "cloudflare",
        model: CLOUDFLARE_MODEL,
        usage,
        finishReason: choice.finish_reason
    };
};