import { mcpManager } from "../mcp/mcp-manager.js";
import type { LlmToolCall } from "../llm/client.js";

export interface ToolResult {
  toolCallId: string;
  name: string;
  result: unknown;
  error?: string;
}

export async function executeTools(toolCalls: LlmToolCall[]): Promise<ToolResult[]> {
  const results: ToolResult[] = [];
  for (const tc of toolCalls) {
    try {
      const result = await mcpManager.callTool(tc.name, tc.arguments);
      results.push({ toolCallId: tc.id, name: tc.name, result });
    } catch (err) {
      results.push({ toolCallId: tc.id, name: tc.name, result: null, error: String(err) });
    }
  }
  return results;
}
