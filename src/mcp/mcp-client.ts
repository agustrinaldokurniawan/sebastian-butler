import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import type { McpServer } from "./mcp-config-store.js";

export interface McpTool {
  name: string;
  description?: string;
  inputSchema: unknown;
}

export interface McpConnection {
  server: McpServer;
  client: Client;
  tools: McpTool[];
}

export async function connectServer(server: McpServer): Promise<McpConnection> {
  const client = new Client(
    { name: "sebastian-butler", version: "0.1.0" },
    { capabilities: {} }
  );

  let transport;
  if (server.transport === "stdio") {
    transport = new StdioClientTransport({
      command: server.command || "npx",
      args: server.args || [],
      env: server.env || {},
    });
  } else if (server.transport === "sse") {
    transport = new SSEClientTransport(new URL(server.url || "http://localhost:3001/sse"));
  } else {
    throw new Error("Unknown transport: " + server.transport);
  }

  await client.connect(transport);

  const result = await client.listTools();
  const tools: McpTool[] = (result.tools || []).map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  }));

  return { server, client, tools };
}

export async function callTool(
  connection: McpConnection,
  toolName: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const result = await connection.client.callTool({
    name: toolName,
    arguments: args,
  });
  return result;
}

export async function disconnectServer(connection: McpConnection): Promise<void> {
  try { await connection.client.close(); } catch {}
}
