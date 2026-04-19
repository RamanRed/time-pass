/**
 * openai-helpers.ts - Multi-provider client with Fallback Shifting
 * Tries Kimi -> Hugging Face -> Ollama
 */

import OpenAI from "openai";
import { CHAT_MODEL } from "./medical-prompts.js";

let _kimiClient: OpenAI | null = null;
let _hfClient: OpenAI | null = null;
let _ollamaClient: OpenAI | null = null;

export function getKimiClient(): OpenAI {
  if (!_kimiClient) {
    _kimiClient = new OpenAI({
      apiKey: process.env.KIMI_API_KEY,
      baseURL: "https://api.moonshot.cn/v1",
    });
  }
  return _kimiClient;
}

export function getHfClient(): OpenAI {
  if (!_hfClient) {
    _hfClient = new OpenAI({
      apiKey: process.env.HF_TOKEN,
      baseURL: "https://router.huggingface.co/v1",
    });
  }
  return _hfClient;
}

export function getOllamaClient(): OpenAI {
  if (!_ollamaClient) {
    _ollamaClient = new OpenAI({
      apiKey: "ollama", // Ignored by Ollama but required by SDK
      baseURL: (process.env.OLLAMA_BASE_URL || "http://localhost:11434") + "/v1",
    });
  }
  return _ollamaClient;
}

export async function openaiChat(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  options: {
    temperature?: number;
    max_tokens?: number;
    tools?: OpenAI.Chat.Completions.ChatCompletionTool[];
    tool_choice?: OpenAI.Chat.Completions.ChatCompletionToolChoiceOption;
  } = {},
): Promise<OpenAI.Chat.Completions.ChatCompletionMessage> {
  const { temperature = 0.2, max_tokens = 2048, tools, tool_choice } = options;

  const tryRequest = async (client: OpenAI, model: string) => {
    const params: OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming = {
      model,
      messages,
      temperature,
      max_tokens,
    };

    if (tools) {
      params.tools       = tools;
      params.tool_choice = tool_choice ?? "auto";
    }

    const resp = await client.chat.completions.create(params);
    return resp.choices[0].message;
  };

  // Define shifting sequence: Kimi -> HF -> Ollama
  const providers = [
    { client: getKimiClient(), model: "moonshot-v1-32k", name: "Kimi" },
    { client: getHfClient(), model: "google/gemma-4-31B-it:novita", name: "Hugging Face" },
    { client: getOllamaClient(), model: CHAT_MODEL, name: "Ollama (Local)" }
  ];

  let lastError: any = null;

  for (const provider of providers) {
    try {
      // console.log(`[AI] Attempting request with ${provider.name} (${provider.model})...`);
      return await tryRequest(provider.client, provider.model);
    } catch (error: any) {
      console.error(`[Ai Shifting] ${provider.name} failed (${error.message}). Shifting to next...`);
      lastError = error;
    }
  }

  throw new Error(`All AI providers in shift-chain failed. Last error: ${lastError?.message}`);
}

// Keeping getOpenAIClient backwards compatible for vector-store:
export function getOpenAIClient(): OpenAI {
  return getKimiClient();
}

export async function openaiChatText(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  temperature = 0.2,
  max_tokens  = 2048,
): Promise<string> {
  const msg = await openaiChat(messages, { temperature, max_tokens });
  return msg.content ?? "";
}

export async function openaiChatJson(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  temperature = 0.1,
  max_tokens  = 4000,
): Promise<Record<string, any>> {
  const raw     = await openaiChatText(messages, temperature, max_tokens);
  let cleaned   = raw.trim().replace(/^```(?:json)?\s*/, "");
  cleaned       = cleaned.replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    console.error("[ollama] JSON parse error | raw[:400]:", cleaned.slice(0, 400));
    return {};
  }
}
