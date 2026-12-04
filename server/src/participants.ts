import type { Participant } from "./types";

type Session = {
  sessionId: string | null;
  socketId: string;
};

const participants = new Map<Participant["pseudo"], Participant>();
const sessions = new Map<Participant["pseudo"], Session>();

function isSameSession(pseudo: Participant["pseudo"], sessionId: unknown): boolean {
  if (typeof sessionId !== "string" || sessionId === "") return false;
  return sessions.get(pseudo)?.sessionId === sessionId;
}

export function checkPseudo(pseudo: unknown, sessionId: unknown): string | null {
  if (typeof pseudo !== "string") return "Pseudo manquant";
  const trimmed = pseudo.trim();
  if (trimmed === "") return "Le pseudo est vide";
  if (participants.has(trimmed) && !isSameSession(trimmed, sessionId)) return `Le pseudo ${trimmed} est déjà pris`;
  return null;
}

export function addParticipant(pseudo: Participant["pseudo"], sessionId: unknown, socketId: string): void {
  participants.set(pseudo, { pseudo, room: null });
  sessions.set(pseudo, { sessionId: typeof sessionId === "string" ? sessionId : null, socketId });
}

export function removeParticipant(pseudo: Participant["pseudo"]): void {
  participants.delete(pseudo);
  sessions.delete(pseudo);
}

export function getSocketId(pseudo: Participant["pseudo"]): string | undefined {
  return sessions.get(pseudo)?.socketId;
}

export function getParticipant(pseudo: Participant["pseudo"]): Participant | undefined {
  return participants.get(pseudo);
}

export function pseudosInRoom(room: string): Participant["pseudo"][] {
  return [...participants.values()]
    .filter((participant) => participant.room === room)
    .map((participant) => participant.pseudo);
}
