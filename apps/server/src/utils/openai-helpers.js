/**
 * openai-helpers.js - Multi-provider client with Fallback Shifting
 * Tries Kimi -> Hugging Face -> Ollama
 */
import OpenAI from "openai";
import { CHAT_MODEL } from "./medical-prompts.js";
let _kimiClient = null;
let _hfClient = null;
let _ollamaClient = null;
export function getKimiClient() {
    if (!_kimiClient) {
        _kimiClient = new OpenAI({
            apiKey: process.env.KIMI_API_KEY,
            baseURL: "https://api.moonshot.ai/v1",
        });
    }
    return _kimiClient;
}
export function getHfClient() {
    if (!_hfClient) {
        _hfClient = new OpenAI({
            apiKey: process.env.HF_TOKEN,
            baseURL: "https://router.huggingface.co/v1",
        });
    }
    return _hfClient;
}
export function getOllamaClient() {
    if (!_ollamaClient) {
        _ollamaClient = new OpenAI({
            apiKey: "ollama", // Ignored by Ollama but required by SDK
            baseURL: (process.env.OLLAMA_BASE_URL || "http://localhost:11434") + "/v1",
        });
    }
    return _ollamaClient;
}
export async function openaiChat(messages, options = {}) {
    const { temperature = 0.2, max_tokens = 2048, tools, tool_choice } = options;
    const tryRequest = async (client, model) => {
        const params = {
            model,
            messages,
            temperature,
            max_tokens,
        };
        if (tools) {
            params.tools = tools;
            params.tool_choice = tool_choice ?? "auto";
        }
        const resp = await client.chat.completions.create(params);
        return resp.choices[0].message;
    };
    // Define shifting sequence: Kimi -> HF (Qwen) -> HF (Gemma) -> Ollama
    const isMultimodal = messages.some((m) => Array.isArray(m.content) && m.content.some((part) => part.type === "image_url"));
    const providers = isMultimodal
        ? [
            { client: getKimiClient(), model: "kimi-k2.6", name: "Kimi (Vision)" },
            { client: getHfClient(), model: "Qwen/Qwen2-VL-72B-Instruct", name: "Hugging Face (Qwen VL)" }
        ]
        : [
            { client: getHfClient(), model: "google/gemma-2-27b-it", name: "Hugging Face (Gemma)" },
            { client: getHfClient(), model: "Qwen/Qwen2.5-72B-Instruct", name: "Hugging Face (Qwen)" },
            { client: getKimiClient(), model: "kimi-k2.6", name: "Kimi" },
            { client: getOllamaClient(), model: CHAT_MODEL, name: "Ollama (Local)" }
        ];
    let lastError = null;
    for (const provider of providers) {
        try {
            // console.log(`[AI] Attempting request with ${provider.name} (${provider.model})...`);
            return await tryRequest(provider.client, provider.model);
        }
        catch (error) {
            console.error(`[Ai Shifting] ${provider.name} failed (${error.message}). Shifting to next...`);
            lastError = error;
        }
    }
    throw new Error(`All AI providers in shift-chain failed. Last error: ${lastError?.message}`);
}
// Keeping getOpenAIClient backwards compatible for vector-store:
export function getOpenAIClient() {
    return getKimiClient();
}
export async function openaiChatText(messages, temperature = 0.2, max_tokens = 2048) {
    const msg = await openaiChat(messages, { temperature, max_tokens });
    return msg.content ?? "";
}
export async function openaiChatJson(messages, temperature = 0.1, max_tokens = 4000) {
    const raw = await openaiChatText(messages, temperature, max_tokens);
    let cleaned = raw.trim().replace(/^```(?:json)?\s*/, "");
    cleaned = cleaned.replace(/\s*```$/, "").trim();
    try {
        return JSON.parse(cleaned);
    }
    catch {
        console.error("[ollama] JSON parse error | raw[:400]:", cleaned.slice(0, 400));
        return {};
    }
}


