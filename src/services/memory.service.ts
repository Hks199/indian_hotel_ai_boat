import type { ChatTurn } from "../types/chat.type.js";

const MAX_TURNS_PER_SESSION = 12;
const SESSION_TTL_MS = 1000 * 60 * 60 * 6;

interface SessionRecord {
  history: ChatTurn[];
  updatedAt: number;
}

const sessionStore = new Map<string, SessionRecord>();

function pruneExpiredSessions() {
  const now = Date.now();

  for (const [sessionId, session] of sessionStore.entries()) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      sessionStore.delete(sessionId);
    }
  }
}

export function getSessionHistory(sessionId: string): ChatTurn[] {
  pruneExpiredSessions();

  const session = sessionStore.get(sessionId);
  if (!session) {
    return [];
  }

  session.updatedAt = Date.now();
  return session.history;
}

export function appendSessionTurn(sessionId: string, userMessage: string, botReply: string) {
  pruneExpiredSessions();

  const previous = sessionStore.get(sessionId)?.history ?? [];
  const newTurns: ChatTurn[] = [
    { role: "user", text: userMessage, timestamp: new Date().toISOString() },
    { role: "model", text: botReply, timestamp: new Date().toISOString() },
  ];
  const nextHistory = [
    ...previous,
    ...newTurns,
  ].slice(-MAX_TURNS_PER_SESSION);

  sessionStore.set(sessionId, {
    history: nextHistory,
    updatedAt: Date.now(),
  });
}

export function resetSession(sessionId: string) {
  sessionStore.delete(sessionId);
}
