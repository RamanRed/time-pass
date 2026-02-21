/**
 * openai-helpers.ts — Singleton OpenAI client + chat wrappers.
 * Ported from docs/main.py lines 178-209.
 */

import OpenAI from "openai";
import { CHAT_MODEL } from "./medical-prompts.js";

let _client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not set. Add it to your .env file.");
    }
    _client = new OpenAI({ apiKey });
  }
  return _client;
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
  const client = getOpenAIClient();
  const { temperature = 0.2, max_tokens = 2048, tools, tool_choice } = options;

  const params: OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming = {
    model: CHAT_MODEL,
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
}

export async function openaiChatText(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  temperature = 0.2,
  max_tokens = 2048,
): Promise<string> {
  const msg = await openaiChat(messages, { temperature, max_tokens });
  return msg.content ?? "";
}

export async function openaiChatJson(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  temperature = 0.1,
  max_tokens = 4000,
): Promise<Record<string, any>> {
  const raw = await openaiChatText(messages, temperature, max_tokens);
  let cleaned = raw.trim().replace(/^```(?:json)?\s*/, "");
  cleaned = cleaned.replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    console.error("[openai] JSON parse error | raw[:400]:", cleaned.slice(0, 400));
    return {};
  }
}
