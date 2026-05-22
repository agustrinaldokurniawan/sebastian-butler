import { messageRouter } from "../../core/message-router.js";

const userSessions = new Map<string, string>();

export async function handleTelegramMessage(userId: string, text: string): Promise<string> {
  try {
    // Get or create session for this user
    let sessionId = userSessions.get(userId);
    if (!sessionId) {
      const session = await messageRouter.newSession("telegram", userId);
      sessionId = session.sessionId;
      userSessions.set(userId, sessionId);
    }

    // Handle /new command
    if (text === "/new") {
      const session = await messageRouter.newSession("telegram", userId);
      sessionId = session.sessionId;
      userSessions.set(userId, sessionId);
      return "New chat session started!";
    }

    return await messageRouter.routeMessage("telegram", userId, text, sessionId);
  } catch (err) {
    return "Sorry, I encountered an error: " + String(err);
  }
}
