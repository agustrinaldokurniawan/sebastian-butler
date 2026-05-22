import { getPrisma } from "../lib/prisma.js";
import { Butler } from "./butler.js";

// In-memory Butler instances keyed by session ID
const butlers = new Map<string, Butler>();

export interface SessionInfo {
  id: string;
  userId: string;
  source: string;
  title: string | null;
  createdAt: Date;
}

export async function createSession(userId: string, source: string): Promise<SessionInfo> {
  const row = await getPrisma().chatSession.create({
    data: { userId, source },
  });
  const butler = new Butler(row.id);
  butlers.set(row.id, butler);
  return {
    id: row.id,
    userId: row.userId,
    source: row.source,
    title: row.title,
    createdAt: row.createdAt,
  };
}

export async function getSession(id: string): Promise<Butler | null> {
  // Check in-memory first
  if (butlers.has(id)) return butlers.get(id)!;

  // Check if session exists in DB
  const row = await getPrisma().chatSession.findUnique({ where: { id } });
  if (!row) return null;

  // Create a new Butler for this existing session
  const butler = new Butler(id);
  butlers.set(id, butler);
  return butler;
}

export async function deleteSession(id: string): Promise<boolean> {
  butlers.delete(id);
  try {
    await getPrisma().chatSession.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export async function listSessions(userId?: string): Promise<SessionInfo[]> {
  const rows = await getPrisma().chatSession.findMany({
    where: userId ? { userId } : undefined,
    orderBy: { updatedAt: "desc" },
    take: 50,
  });
  return rows.map(r => ({
    id: r.id,
    userId: r.userId,
    source: r.source,
    title: r.title,
    createdAt: r.createdAt,
  }));
}

// Persist a chat message to the database
export async function persistMessage(
  sessionId: string,
  role: "user" | "assistant" | "system",
  content: string,
  toolCalls?: any
): Promise<void> {
  await getPrisma().chatMessage.create({
    data: {
      sessionId,
      role,
      content,
      toolCalls: toolCalls ?? undefined,
    },
  });
}

// Load message history for a session
export async function loadHistory(sessionId: string): Promise<{ role: string; content: string }[]> {
  const rows = await getPrisma().chatMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  return rows.map(r => ({ role: r.role, content: r.content }));
}

// Delete all messages for a session
export async function clearSessionMessages(sessionId: string): Promise<void> {
  await getPrisma().chatMessage.deleteMany({ where: { sessionId } });
}

// Clean up stale in-memory butlers (call periodically or on shutdown)
export function cleanupButlers(): void {
  butlers.clear();
}

// Maximum messages to keep per session (oldest are pruned)
const MAX_MESSAGES_PER_SESSION = 200;
// Maximum sessions to keep (oldest are deleted with their messages)
const MAX_SESSIONS = 100;

// Truncate old messages beyond the per-session limit
export async function truncateMessages(): Promise<number> {
  let removed = 0;
  const sessions = await getPrisma().chatSession.findMany({
    select: { id: true },
  });
  for (const session of sessions) {
    const messageIds = await getPrisma().chatMessage.findMany({
      where: { sessionId: session.id },
      select: { id: true },
      orderBy: { createdAt: "desc" },
      skip: MAX_MESSAGES_PER_SESSION,
      take: 10000,
    });
    if (messageIds.length > 0) {
      const ids = messageIds.map(m => m.id);
      await getPrisma().chatMessage.deleteMany({ where: { id: { in: ids } } });
      removed += ids.length;
    }
  }
  return removed;
}

// Remove oldest sessions (and their messages via cascade) beyond the limit
export async function truncateSessions(): Promise<number> {
  const count = await getPrisma().chatSession.count();
  if (count <= MAX_SESSIONS) return 0;
  const excess = count - MAX_SESSIONS;
  const oldest = await getPrisma().chatSession.findMany({
    orderBy: { updatedAt: "asc" },
    take: excess,
    select: { id: true },
  });
  for (const s of oldest) {
    butlers.delete(s.id);
  }
  const result = await getPrisma().chatSession.deleteMany({
    where: { id: { in: oldest.map(s => s.id) } },
  });
  return result.count;
}
