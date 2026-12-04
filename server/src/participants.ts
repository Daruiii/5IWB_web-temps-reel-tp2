import type { Participant } from "./types";

const participants = new Map<Participant["pseudo"], Participant>();

export function checkPseudo(pseudo: unknown): string | null {
  if (typeof pseudo !== "string") return "Pseudo manquant";
  const trimmed = pseudo.trim();
  if (trimmed === "") return "Le pseudo est vide";
  if (participants.has(trimmed)) return `Le pseudo ${trimmed} est déjà pris`;
  return null;
}

export function addParticipant(pseudo: Participant["pseudo"]): void {
  participants.set(pseudo, { pseudo, room: null });
}

export function removeParticipant(pseudo: Participant["pseudo"]): void {
  participants.delete(pseudo);
}

export function getParticipant(pseudo: Participant["pseudo"]): Participant | undefined {
  return participants.get(pseudo);
}

export function pseudosInRoom(room: string): Participant["pseudo"][] {
  return [...participants.values()]
    .filter((participant) => participant.room === room)
    .map((participant) => participant.pseudo);
}
