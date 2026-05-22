import { loadConfig, getServers } from "./mcp-config-store.js";
import { mcpManager } from "./mcp-manager.js";

type ChangeCallback = () => void;

export class McpHotReload {
  private callbacks: Set<ChangeCallback> = new Set();

  onChange(cb: ChangeCallback): () => void {
    this.callbacks.add(cb);
    return () => this.callbacks.delete(cb);
  }

  start(): void {
    console.log("[MCP] Hot-reload enabled (database-driven)");
  }

  async reloadFromDb(): Promise<void> {
    console.log("[MCP] Reloading from database...");
    const oldEnabled = (await getServers()).filter(s => s.enabled);
    await loadConfig();
    const newEnabled = (await getServers()).filter(s => s.enabled);
    for (const old of oldEnabled) {
      if (!newEnabled.find(s => s.id === old.id)) await mcpManager.stopServer(old.id);
    }
    for (const svr of newEnabled) {
      const old = oldEnabled.find(s => s.id === svr.id);
      if (!old) await mcpManager.startServer(svr);
      else if (old.command !== svr.command || old.url !== svr.url || old.transport !== svr.transport)
        await mcpManager.restartServer(svr);
    }
    for (const cb of this.callbacks) cb();
  }

  stop(): void {
    // Nothing to clean up
  }
}

export const mcpHotReload = new McpHotReload();
