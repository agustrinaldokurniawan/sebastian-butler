import express from "express";
import { requireAuth } from "./auth.js";
import { getServers, addServer, updateServer, deleteServer, getServer } from "../../mcp/mcp-config-store.js";
import { mcpManager } from "../../mcp/mcp-manager.js";

export const mcpApiRouter = express.Router();

mcpApiRouter.use(express.json());
mcpApiRouter.use(requireAuth);

// List all MCP servers
mcpApiRouter.get("/", async (_req, res) => {
  const servers = await getServers();
  res.json(servers);
});

// Get single server
mcpApiRouter.get("/:id", async (req, res) => {
  const server = await getServer(req.params.id);
  if (!server) return res.status(404).json({ error: "Not found" });
  res.json(server);
});

// Add server
mcpApiRouter.post("/", async (req, res) => {
  try {
    const server = await addServer(req.body);
    if (server.enabled) {
      await mcpManager.startServer(server);
    }
    res.status(201).json(server);
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// Update server
mcpApiRouter.put("/:id", async (req, res) => {
  const old = await getServer(req.params.id);
  const server = await updateServer(req.params.id, req.body);
  if (!server) return res.status(404).json({ error: "Not found" });
  await mcpManager.restartServer(server);
  res.json(server);
});

// Delete server
mcpApiRouter.delete("/:id", async (req, res) => {
  await mcpManager.stopServer(req.params.id);
  const deleted = await deleteServer(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Not found" });
  res.json({ success: true });
});
