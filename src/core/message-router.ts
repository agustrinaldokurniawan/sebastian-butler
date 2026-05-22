import { createSession, getSession, deleteSession, listSessions as listSessionInfos } from "./session.js";

class MessageRouter {
  async routeMessage(source: string, userId: string, message: string, sessionId?: string): Promise<string> {
    console.log("[" + source + "] <" + userId + "> " + message);

    if (!sessionId) {
      return "Session not found. Please start a new chat.";
    }

    const butler = await getSession(sessionId);
    if (!butler) {
      return "Session not found. Please start a new chat.";
    }

    try {
      return await butler.processMessage(message);
    } catch (err) {
      console.error("[Router] Error:", err);
      return "Sorry, I encountered an error: " + String(err);
    }
  }

  async newSession(source: string, userId: string): Promise<{ sessionId: string }> {
    const session = await createSession(userId, source);
    return { sessionId: session.id };
  }

  async deleteSession(sessionId: string): Promise<boolean> {
    return deleteSession(sessionId);
  }

  async listSessions(userId?: string) {
    const sessions = await listSessionInfos(userId);
    return sessions.map(s => ({
      id: s.id,
      userId: s.userId,
      source: s.source,
      title: s.title,
      createdAt: s.createdAt,
    }));
  }
}

export const messageRouter = new MessageRouter();
