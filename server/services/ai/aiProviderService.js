import { generateGroqContent } from "./providers/groqProvider.js";
import { generateCloudflareContent } from "./providers/cloudflareProvider.js";

// =============================================
// STEP 1: Register available AI providers
// =============================================

const providers = {
    groq: {
        name: "Groq",
        generate: generateGroqContent
    },
    cloudflare: {
        name: "Cloudflare",
        generate: generateCloudflareContent
    }
};

// =============================================
// STEP 2: Provider configuration
// =============================================

const DEFAULT_PROVIDER_ORDER = ["groq", "cloudflare"];
const GROQ_SAFE_REQUEST_TOKEN_BUDGET = Number(process.env.GROQ_SAFE_REQUEST_TOKEN_BUDGET || 6500);
const INPUT_ESTIMATE_SAFETY_FACTOR = Number(process.env.INPUT_ESTIMATE_SAFETY_FACTOR || 1.5);

// =============================================
// STEP 3: Get configured provider order
// =============================================

const getConfiguredProviders = () => {
    const configuredOrder = process.env.AI_PROVIDER_ORDER
        ? process.env.AI_PROVIDER_ORDER
            .split(",")
            .map(name => name.trim().toLowerCase())
        : DEFAULT_PROVIDER_ORDER;

    const availableProviders = configuredOrder.filter(name => providers[name]);

    if (!availableProviders.length) {
        throw new Error("No valid AI providers are configured.");
    }

    return [...new Set(availableProviders)];
};

// =============================================
// STEP 4: Select the first provider
// =============================================

const getProviderOrder = (estimatedInputTokens, maxOutputTokens) => {
    const configuredProviders = getConfiguredProviders();

    const hasValidEstimate =
        Number.isFinite(estimatedInputTokens) && estimatedInputTokens >= 0;

    // Add a safety margin because our local
    // character-based estimator is approximate.
    const adjustedInputTokens = hasValidEstimate
        ? Math.ceil(estimatedInputTokens * INPUT_ESTIMATE_SAFETY_FACTOR)
        : Infinity;

    // Consider both input and maximum output budget.
    const estimatedRequestTokens = adjustedInputTokens + maxOutputTokens;

    const groqCanHandleRequest =
        estimatedRequestTokens <= GROQ_SAFE_REQUEST_TOKEN_BUDGET;

    const preferredProvider = groqCanHandleRequest ? "groq" : "cloudflare";

    console.log("Estimated adjusted input:", adjustedInputTokens);
    console.log("Maximum output budget:", maxOutputTokens);
    console.log("Estimated request budget:", estimatedRequestTokens);
    console.log("Groq suitable:", groqCanHandleRequest);

    // Do not send oversized requests to Groq as fallback.
    const fallbackProviders = configuredProviders.filter(
        name =>
            name !== preferredProvider &&
            (name !== "groq" || groqCanHandleRequest)
    );

    return [preferredProvider, ...fallbackProviders].filter(
        name => configuredProviders.includes(name)
    );
};

// =============================================
// STEP 5: Determine whether fallback is allowed
// =============================================

const isFallbackEligible = (error) => {
    // -----------------------------------------
    // 1. Missing provider configuration
    // -----------------------------------------

    const configurationErrors = ["MISSING_API_KEY", "MISSING_ACCOUNT_ID"];

    if (configurationErrors.includes(error.code)) {
        return true;
    }

    // -----------------------------------------
    // 2. Provider authentication/access errors
    // -----------------------------------------

    const authenticationErrors = [
        "invalid_api_key",
        "authentication_error",
        "permission_denied"
    ];

    if (authenticationErrors.includes(error.code)) {
        return true;
    }

    if ([401, 403].includes(error.status)) {
        return true;
    }

    // -----------------------------------------
    // 3. Unusable AI output
    // -----------------------------------------

    const outputErrors = ["OUTPUT_TRUNCATED", "EMPTY_RESPONSE", "INVALID_JSON"];

    if (outputErrors.includes(error.code)) {
        return true;
    }

    // -----------------------------------------
    // 4. Temporary provider failures
    // -----------------------------------------

    const temporaryStatuses = [408, 409, 429, 500, 502, 503, 504];

    if (temporaryStatuses.includes(error.status)) {
        return true;
    }

    // -----------------------------------------
    // 5. Temporary network failures
    // -----------------------------------------

    const temporaryCodes = ["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "EAI_AGAIN"];

    if (temporaryCodes.includes(error.code)) {
        return true;
    }

    return false;
};

// =============================================
// STEP 6: Main AI generation function
// =============================================

export const generateAIResponse = async ({
    systemInstruction,
    prompt,
    responseJsonSchema = null,
    temperature = 0.4,
    maxOutputTokens = 4096,
    estimatedInputTokens = null,
    enableThinking = true
}) => {
    const providerOrder = getProviderOrder(estimatedInputTokens, maxOutputTokens);

    console.log("----------------------------------");
    console.log("AI generation started.");
    console.log("Estimated input tokens:", estimatedInputTokens ?? "Unavailable");
    console.log("Provider execution order:", providerOrder.join(" -> "));
    console.log("----------------------------------");

    const failures = [];

    // =========================================
    // Try providers in the selected order
    // =========================================

    for (let index = 0; index < providerOrder.length; index++) {
        const providerName = providerOrder[index];
        const provider = providers[providerName];

        try {
            console.log(`Trying AI provider: ${provider.name}`);

            const result = await provider.generate({
                systemInstruction,
                prompt,
                responseJsonSchema,
                temperature,
                maxOutputTokens,
                enableThinking
            });

            console.log(`AI generation successful using ${provider.name}.`);
            console.log("Actual token usage:", result.usage);
            console.log("Finish reason:", result.finishReason);
            console.log("----------------------------------");

            return result;
        } catch (error) {
            console.error(`${provider.name} generation failed:`, {
                status: error.status,
                code: error.code,
                message: error.message
            });

            failures.push({
                provider: providerName,
                status: error.status ?? null,
                code: error.code ?? null,
                message: error.message
            });

            // Stop if this isn't a recoverable provider failure.
            if (!isFallbackEligible(error)) {
                throw error;
            }

            const hasNextProvider = index < providerOrder.length - 1;

            if (!hasNextProvider) {
                break;
            }

            console.warn("Switching to the next AI provider...");
        }
    }

    // =========================================
    // All configured providers failed
    // =========================================

    const finalError = new Error("All configured AI providers failed.");

    finalError.name = "AIProviderError";
    finalError.code = "ALL_PROVIDERS_FAILED";
    finalError.status = 503;
    finalError.failures = failures;

    console.error("All AI providers are unavailable:", failures);

    throw finalError;
};