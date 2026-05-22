import { WebSocketServer, WebSocket } from "ws";
import type express from "express";
import { messageRouter } from "../../core/message-router.js";
import { loadHistory } from "../../core/session.js";

export function setupChatWebSocket(server: express.Application, wss: WebSocketServer): void {
  wss.on("connection", async (ws: WebSocket) => {
    console.log("[Chat] WebSocket client connected");

    ws.on("message", async (raw) => {
      try {
        const data = JSON.parse(raw.toString());

        // Load session history (used on initial connect or page reload for an existing session)
        if (data.type === "load-session" && data.sessionId) {
          const history = await loadHistory(data.sessionId);
          ws.send(JSON.stringify({ type: "session-created", sessionId: data.sessionId }));
          ws.send(JSON.stringify({ type: "history", messages: history }));
          return;
        }

        // Switch to a different session (from the sidebar)
        if (data.type === "switch-session" && data.sessionId) {
          const history = await loadHistory(data.sessionId);
          ws.send(JSON.stringify({ type: "session-created", sessionId: data.sessionId }));
          ws.send(JSON.stringify({ type: "history", messages: history }));
          return;
        }

        // Process a chat message
        if (data.type === "message" && data.content) {
          let sessionId = data.sessionId;

          // Auto-create session if no sessionId provided (new chat)
          if (!sessionId) {
            const { sessionId: newId } = await messageRouter.newSession("web", "ws-user");
            sessionId = newId;
            ws.send(JSON.stringify({ type: "session-created", sessionId: newId }));
          }

          const response = await messageRouter.routeMessage("web", "ws-user", data.content, sessionId);
          ws.send(JSON.stringify({ type: "response", content: response }));
          ws.send(JSON.stringify({ type: "done" }));
        }
      } catch (err) {
        ws.send(JSON.stringify({ type: "error", message: "Failed to process message: " + String(err) }));
      }
    });

    ws.on("close", () => {
      console.log("[Chat] WebSocket client disconnected");
    });

    ws.on("error", (err) => {
      console.error("[Chat] WebSocket error:", err);
    });
  });
}
