import { loadConfig, getServers, type McpServer } from "./mcp-config-store.js";
import { connectServer, disconnectServer, type McpConnection, type McpTool } from "./mcp-client.js";

type Listener = (tools: McpTool[]) => void;

export class McpManager {
  private connections: Map<string, McpConnection> = new Map();
  private listeners: Set<Listener> = new Set();

  onToolsChanged(cb: Listener): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify() {
    const allTools = this.getAllTools();
    for (const cb of this.listeners) cb(allTools);
  }

  getAllTools(): McpTool[] {
    const tools: McpTool[] = [];
    for (const conn of this.connections.values()) {
      tools.push(...conn.tools);
    }
    return tools;
  }

  async initialize(): Promise<void> {
    await loadConfig();
    const servers = await getServers();
    for (const server of servers) {
      if (server.enabled) await this.startServer(server);
    }
  }

  async startServer(server: McpServer): Promise<void> {
    try {
      const conn = await connectServer(server);
      this.connections.set(server.id, conn);
      console.log("[MCP] Connected: " + server.name + " (" + conn.tools.length + " tools)");
      this.notify();
    } catch (err) {
      console.error("[MCP] Failed to connect " + server.name + ":", err);
    }
  }

  async stopServer(serverId: string): Promise<void> {
    const conn = this.connections.get(serverId);
    if (conn) {
      await disconnectServer(conn);
      this.connections.delete(serverId);
      console.log("[MCP] Disconnected: " + conn.server.name);
      this.notify();
    }
  }

  async restartServer(server: McpServer): Promise<void> {
    await this.stopServer(server.id);
    if (server.enabled) await this.startServer(server);
  }

  async callTool(toolName: string, args: Record<string, unknown>): Promise<unknown> {
    for (const conn of this.connections.values()) {
      if (conn.tools.find(t => t.name === toolName)) {
        const m = await import("./mcp-client.js");
        return m.callTool(conn, toolName, args);
      }
    }
    throw new Error("Tool not found: " + toolName);
  }

  async shutdown(): Promise<void> {
    for (const [, conn] of this.connections) await disconnectServer(conn);
    this.connections.clear();
    this.listeners.clear();
  }
}

export const mcpManager = new McpManager();
