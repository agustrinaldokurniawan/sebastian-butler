import type { McpTool } from "../mcp/mcp-client.js";

export interface OpenAiTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export function buildTools(mcpTools: McpTool[]): OpenAiTool[] {
  return mcpTools.map(tool => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description || "",
      parameters: (tool.inputSchema as Record<string, unknown>) || {},
    },
  }));
}
