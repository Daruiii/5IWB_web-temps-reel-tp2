import type { Participant } from "./types";

const participants = new Map<Participant["pseudo"], Participant>();

export function checkPseudo(pseudo: unknown): string | null {
  if (typeof pseudo !== "string") return "Pseudo manquant";
  if (pseudo.trim() === "") return "Le pseudo est vide";
  if (participants.has(pseudo.trim())) return `Le pseudo ${pseudo.trim()} est déjà pris`;
  return null;
}

export function addParticipant(pseudo: Participant["pseudo"]): Participant {
  const participant: Participant = { pseudo, room: null };
  participants.set(pseudo, participant);
  return participant;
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
