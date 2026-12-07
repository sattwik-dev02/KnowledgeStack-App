import OpenAI from "openai";

// =============================================
// STEP 1: Groq Configuration
// =============================================

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const GROQ_TIMEOUT = Number(process.env.GROQ_TIMEOUT_MS || 90000);
const REASONING_EFFORT = process.env.GROQ_REASONING_EFFORT || "low";

// =============================================
// STEP 2: Initialize Groq Client
// =============================================

let groqClient = null;

const getGroqClient = () => {
    if (!process.env.GROQ_API_KEY) {
        const error = new Error("GROQ_API_KEY is missing from environment variables.");

        error.code = "MISSING_API_KEY";
        error.provider = "groq";

        throw error;
    }

    if (!groqClient) {
        groqClient = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: GROQ_BASE_URL,
            // Let our central provider service handle retries.
            maxRetries: 0,
            timeout: GROQ_TIMEOUT
        });
    }

    return groqClient;
};

// =============================================
// STEP 3: Check Strict JSON Schema Compatibility
// =============================================

// Strict structured outputs require:
// 1. Every object property to be required.
// 2. additionalProperties: false on every object.

const isStrictSchemaCompatible = (schema) => {
    let compatible = true;

    const inspect = (node) => {
        if (!node || typeof node !== "object") {
            return;
        }

        if (node.type === "object" || node.properties) {
            const properties = node.properties || {};
            const propertyNames = Object.keys(properties);
            const required = Array.isArray(node.required) ? node.required : [];
            const allPropertiesRequired = propertyNames.every(key => required.includes(key));

            if (!allPropertiesRequired) {
                compatible = false;
            }

            // Inspect nested object properties
            Object.values(properties).forEach(inspect);
        }

        // Inspect array items
        if (node.items) {
            inspect(node.items);
        }

        // Inspect nested schema combinations
        ["anyOf", "oneOf", "allOf"].forEach(key => {
            if (Array.isArray(node[key])) {
                node[key].forEach(inspect);
            }
        });
    };

    inspect(schema);

    return compatible;
};

// =============================================
// STEP 4: Convert Schema to Strict JSON Schema
// =============================================

const makeStrictSchema = (schema) => {
    // Avoid modifying the original schema.
    const strictSchema = JSON.parse(JSON.stringify(schema));

    const applyStrictRules = (node) => {
        if (!node || typeof node !== "object") {
            return;
        }

        if (node.type === "object" || node.properties) {
            const properties = node.properties || {};

            // Strict mode requires all properties.
            node.required = Object.keys(properties);

            // Disallow additional object properties.
            node.additionalProperties = false;

            Object.values(properties).forEach(applyStrictRules);
        }

        if (node.items) {
            applyStrictRules(node.items);
        }

        ["anyOf", "oneOf", "allOf"].forEach(key => {
            if (Array.isArray(node[key])) {
                node[key].forEach(applyStrictRules);
            }
        });
    };

    applyStrictRules(strictSchema);

    return strictSchema;
};

// =============================================
// STEP 5: Normalize Provider Errors
// =============================================

const createProviderError = (error) => {
    const providerError = new Error(`Groq generation failed: ${error.message}`, { cause: error });

    providerError.name = "AIProviderError";
    providerError.provider = "groq";
    providerError.status = error.status ?? null;
    providerError.code = error.code ?? null;
    providerError.headers = error.headers ?? null;

    const retryAfter = error.headers?.get?.("retry-after");

    providerError.retryAfter = retryAfter ? Number(retryAfter) : null;
    providerError.isRetryable =
        [408, 409, 429, 498, 500, 502, 503, 504].includes(providerError.status) ||
        ["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "EAI_AGAIN"].includes(providerError.code);

    return providerError;
};

// =============================================
// STEP 6: Generate AI Content Using Groq
// =============================================

export const generateGroqContent = async ({
    systemInstruction,
    prompt,
    responseJsonSchema = null,
    temperature = 0.4,
    maxOutputTokens = 4096
}) => {
    // Validate inputs
    if (!prompt || typeof prompt !== "string") {
        throw new Error("A valid AI prompt is required.");
    }

    const client = getGroqClient();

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
        model: GROQ_MODEL,
        messages,
        temperature,
        max_completion_tokens: maxOutputTokens,
        reasoning_effort: REASONING_EFFORT,
        // Avoid exposing the reasoning field.
        include_reasoning: false
    };

    // -----------------------------------------
    // Configure structured JSON output
    // -----------------------------------------

    if (responseJsonSchema) {
        const useStrictMode = isStrictSchemaCompatible(responseJsonSchema);
        const schema = useStrictMode ? makeStrictSchema(responseJsonSchema) : responseJsonSchema;

        request.response_format = {
            type: "json_schema",
            json_schema: {
                name: "knowledge_stack_response",
                strict: useStrictMode,
                schema
            }
        };

        console.log(`Groq JSON output mode: ${useStrictMode ? "Strict" : "Best-effort"}`);
    }

    // -----------------------------------------
    // Send request to Groq
    // -----------------------------------------

    let response;
    const startTime = Date.now();

    try {
        console.log("Generating response using Groq...");
        console.log("Model:", GROQ_MODEL);

        response = await client.chat.completions.create(request);

        console.log("Groq generation completed.");
        console.log("Generation duration:", `${Date.now() - startTime} ms`);
    } catch (error) {
        console.error("Groq API error:", {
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
    const generatedText = choice?.message?.content;

    if (choice?.finish_reason === "length") {
        const error = new Error(`Groq response reached the output limit of ${maxOutputTokens} tokens.`);

        error.name = "AIProviderOutputError";
        error.provider = "groq";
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
        const error = new Error(choice?.message?.refusal || "Groq returned an empty AI response.");

        error.name = "AIProviderOutputError";
        error.provider = "groq";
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
            const parsingError = new Error("Groq returned invalid JSON.");

            parsingError.name = "AIProviderOutputError";
            parsingError.provider = "groq";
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
    // Return normalized provider response
    // -----------------------------------------

    return {
        content,
        provider: "groq",
        model: GROQ_MODEL,
        usage,
        finishReason: choice.finish_reason
    };
};