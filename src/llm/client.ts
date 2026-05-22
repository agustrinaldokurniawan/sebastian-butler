import OpenAI from "openai";
import { modelManager } from "../models/model-manager.js";
import type { OpenAiTool } from "./tool-builder.js";

export interface LlmMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface LlmResponse {
  content: string;
  toolCalls: LlmToolCall[];
}

let activeClient: OpenAI | null = null;

function getClient(): OpenAI {
  if (activeClient) return activeClient;
  return createClient();
}

export function createClient(): OpenAI {
  const modelCfg = modelManager.getActiveModel();
  if (!modelCfg) throw new Error("No active model configured");
  const apiKey = modelCfg.apiKey === "__from_env__"
    ? (process.env.DEEPSEEK_API_KEY || "")
    : modelCfg.apiKey;
  activeClient = new OpenAI({ baseURL: modelCfg.baseUrl, apiKey });
  return activeClient;
}

export function resetClient(): void {
  activeClient = null;
}

export async function chat(
  messages: LlmMessage[],
  tools: OpenAiTool[]
): Promise<LlmResponse> {
  const client = getClient();
  const modelCfg = modelManager.getActiveModel();
  if (!modelCfg) throw new Error("No active model");

  const response = await client.chat.completions.create({
    model: modelCfg.modelName,
    messages: messages.map(m => ({ role: m.role, content: m.content })),
    tools: tools.length > 0 ? tools : undefined,
    tool_choice: tools.length > 0 ? "auto" : undefined,
  });

  const choice = response.choices[0];
  const content = choice.message?.content || "";
  const toolCalls: LlmToolCall[] = (choice.message?.tool_calls || []).map(tc => ({
    id: tc.id,
    name: tc.function.name,
    arguments: JSON.parse(tc.function.arguments || "{}"),
  }));
  return { content, toolCalls };
}
