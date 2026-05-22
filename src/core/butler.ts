import { buildTools } from "../llm/tool-builder.js";
import { chat, type LlmMessage, type LlmResponse } from "../llm/client.js";
import { getSystemPrompt } from "../llm/system-prompt.js";
import { executeTools } from "./tool-executor.js";
import { mcpManager } from "../mcp/mcp-manager.js";
import type { McpTool } from "../mcp/mcp-client.js";
import { persistMessage } from "./session.js";
import { getPrisma } from "../lib/prisma.js";

export class Butler {
  private history: LlmMessage[] = [];
  private currentTools: McpTool[] = [];
  private sessionId: string | null = null;

  constructor(sessionId?: string) {
    this.history.push({ role: "system", content: getSystemPrompt() });
    mcpManager.onToolsChanged((tools) => { this.currentTools = tools; });
    if (sessionId) {
      this.sessionId = sessionId;
    }
  }

  setSessionId(id: string): void {
    this.sessionId = id;
  }

  async processMessage(userMessage: string): Promise<string> {
    // Auto-title the session from the first user message
    if (this.sessionId && this.history.filter(m => m.role === "user").length === 0) {
      const title = userMessage.length > 60 ? userMessage.substring(0, 57) + "..." : userMessage;
      try {
        await getPrisma().chatSession.update({
          where: { id: this.sessionId },
          data: { title },
        });
      } catch { /* ignore */ }
    }
    this.history.push({ role: "user", content: userMessage });
    if (this.sessionId) {
      await persistMessage(this.sessionId, "user", userMessage);
    }
    const openAiTools = buildTools(this.currentTools);

    let response: LlmResponse;
    try { response = await chat(this.history, openAiTools); }
    catch (err) {
      const errorMsg = "Error: " + String(err);
      this.history.push({ role: "assistant", content: errorMsg });
      if (this.sessionId) {
        await persistMessage(this.sessionId, "assistant", errorMsg);
      }
      return errorMsg;
    }

    if (response.toolCalls.length === 0) {
      this.history.push({ role: "assistant", content: response.content });
      if (this.sessionId) {
        await persistMessage(this.sessionId, "assistant", response.content);
      }
      return response.content;
    }

    this.history.push({ role: "assistant", content: response.content || "Using tools..." });
    if (this.sessionId) {
      await persistMessage(this.sessionId, "assistant", response.content || "Using tools...", response.toolCalls);
    }

    const toolResults = await executeTools(response.toolCalls);

    for (const tr of toolResults) {
      const resultStr = tr.error ? "Error: " + tr.error : "Result: " + JSON.stringify(tr.result, null, 2);
      this.history.push({ role: "user", content: "[Tool " + tr.name + " result]\n" + resultStr });
    }

    try {
      const finalResponse = await chat(this.history, openAiTools);
      this.history.push({ role: "assistant", content: finalResponse.content });
      if (this.sessionId) {
        await persistMessage(this.sessionId, "assistant", finalResponse.content);
      }
      return finalResponse.content;
    } catch (err) {
      const errorMsg = "Error after tool use: " + String(err);
      this.history.push({ role: "assistant", content: errorMsg });
      if (this.sessionId) {
        await persistMessage(this.sessionId, "assistant", errorMsg);
      }
      return errorMsg;
    }
  }

  getHistory(): LlmMessage[] { return this.history.filter(m => m.role !== "system"); }
  clearHistory(): void { this.history = [{ role: "system", content: getSystemPrompt() }]; }
}
