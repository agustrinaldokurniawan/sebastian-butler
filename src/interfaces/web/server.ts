import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer } from "ws";
import { fileURLToPath } from "url";
import { config } from "../../config/index.js";
import { setupAuth } from "./auth.js";
import { mcpApiRouter } from "./mcp-api-routes.js";
import { modelApiRouter } from "./model-api-routes.js";
import { setupChatWebSocket } from "./chat-routes.js";
import { messageRouter } from "../../core/message-router.js";
import { getActiveModel } from "../../models/model-config-store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");

export async function startWebServer(): Promise<void> {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });

  // Setup auth
  setupAuth(app);

  // API routes (auth-protected CRUD)
  app.use("/api/mcp-servers", mcpApiRouter);
  app.use("/api/models", modelApiRouter);

  // Public read-only model endpoints (no auth required for chat)
  app.get("/api/models/active", async (_req, res) => {
    const model = await getActiveModel();
    res.json({ model });
  });

  // Sessions API (no auth required - tied to WS connection)
  app.get("/api/sessions", async (_req, res) => {
    const sessions = await messageRouter.listSessions();
    res.json({ sessions });
  });

  // Chat WebSocket
  setupChatWebSocket(app, wss);

  // Serve static files
  app.use(express.static(publicDir));

  // SPA fallback
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) {
      res.status(404).json({ error: "API endpoint not found" });
      return;
    }
    res.sendFile(path.join(publicDir, "index.html"));
  });

  server.listen(config.port, () => {
    console.log("[Web] Server running on http://localhost:" + config.port);
    console.log("[Web] Dashboard: http://localhost:" + config.port + "/dashboard");
    console.log("[Web] Chat:      http://localhost:" + config.port);
  });
}
