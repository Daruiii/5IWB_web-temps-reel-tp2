import type { Answer, AppServer } from "./events";
import { isRoom } from "./config";
import { pseudosInRoom } from "./participants";
import type { Poll, Vote } from "./types";

const polls = new Map<Poll["id"], Poll>();
const lastPollOfRoom = new Map<string, Poll["id"]>();
const endTimes = new Map<Poll["id"], number>();
const votes: Vote[] = [];
let nextPollId = 1;

export type Results = Record<string, number>;

export type PollState = {
  room: string;
  poll: Poll | null;
  results: Results;
  secondsLeft: number | null;
};

export type RoomStats = {
  room: string;
  pseudos: string[];
  voted: number;
};

export function getRoomPoll(room: string): Poll | null {
  const pollId = lastPollOfRoom.get(room);
  if (pollId === undefined) return null;
  return polls.get(pollId) ?? null;
}

export function getResults(poll: Poll): Results {
  const results: Results = {};
  for (const choice of poll.choices) results[choice] = 0;
  for (const vote of votes) {
    if (vote.pollId === poll.id) results[vote.choice]++;
  }
  return results;
}

export function getPollState(room: string): PollState {
  const poll = getRoomPoll(room);
  const endTime = poll?.open ? endTimes.get(poll.id) : undefined;
  const secondsLeft = endTime ? Math.max(0, Math.round((endTime - Date.now()) / 1000)) : null;
  return { room, poll, results: poll ? getResults(poll) : {}, secondsLeft };
}

export function getRoomStats(room: string): RoomStats {
  const pseudos = pseudosInRoom(room);
  const poll = getRoomPoll(room);
  const voted = poll ? pseudos.filter((pseudo) => getVoteOf(poll.id, pseudo)).length : 0;
  return { room, pseudos, voted };
}

export function sendRoomStats(io: AppServer, room: string): void {
  io.of("/host").emit("room:stats", getRoomStats(room));
}

export function sendPollState(io: AppServer, room: string): void {
  const state = getPollState(room);
  io.to(room).emit("poll:state", state);
  io.of("/host").emit("poll:state", state);
  sendRoomStats(io, room);
}

function readChoices(choices: unknown): string[] | null {
  if (!Array.isArray(choices)) return null;
  const cleaned: string[] = [];
  for (const choice of choices) {
    if (typeof choice === "string" && choice.trim() !== "") cleaned.push(choice.trim());
  }
  return cleaned;
}

function isValidDuration(duration: unknown): duration is number {
  return typeof duration === "number" && Number.isInteger(duration) && duration >= 5 && duration <= 3600;
}

export function openPoll(room: unknown, question: unknown, choices: unknown, duration: unknown): Answer {
  if (!isRoom(room)) return { ok: false, error: "Cette salle n'existe pas" };
  if (typeof question !== "string" || question.trim() === "") return { ok: false, error: "La question est vide" };

  const cleanChoices = readChoices(choices);
  if (!cleanChoices || cleanChoices.length < 2 || cleanChoices.length > 4) {
    return { ok: false, error: "Il faut entre 2 et 4 choix" };
  }
  if (new Set(cleanChoices).size !== cleanChoices.length) return { ok: false, error: "Deux choix sont identiques" };
  if (duration !== undefined && duration !== null && !isValidDuration(duration)) {
    return { ok: false, error: "La durée doit être entre 5 et 3600 secondes" };
  }
  if (getRoomPoll(room)?.open) return { ok: false, error: `Un sondage est déjà ouvert dans ${room}` };

  const poll: Poll = { id: nextPollId++, room, question: question.trim(), choices: cleanChoices, open: true };
  polls.set(poll.id, poll);
  lastPollOfRoom.set(room, poll.id);
  if (isValidDuration(duration)) endTimes.set(poll.id, Date.now() + duration * 1000);
  return { ok: true };
}

export function scheduleEnd(io: AppServer, room: string): void {
  const poll = getRoomPoll(room);
  const endTime = poll ? endTimes.get(poll.id) : undefined;
  if (!poll || !endTime) return;

  setTimeout(() => {
    if (!poll.open) return;
    poll.open = false;
    sendPollState(io, room);
  }, endTime - Date.now());
}

export function closePoll(room: unknown): Answer {
  if (!isRoom(room)) return { ok: false, error: "Cette salle n'existe pas" };
  const poll = getRoomPoll(room);
  if (!poll?.open) return { ok: false, error: `Aucun sondage ouvert dans ${room}` };

  poll.open = false;
  return { ok: true };
}

export function getVoteOf(pollId: Poll["id"], pseudo: string): string | undefined {
  return votes.find((vote) => vote.pollId === pollId && vote.pseudo === pseudo)?.choice;
}

export function castVote(pseudo: string, room: string | null, pollId: unknown, choice: unknown): Answer {
  const poll = typeof pollId === "number" ? polls.get(pollId) : undefined;
  if (!poll) return { ok: false, error: "Sondage introuvable" };
  if (!poll.open) return { ok: false, error: "Le sondage est clos" };
  if (typeof choice !== "string" || !poll.choices.includes(choice)) return { ok: false, error: "Choix inconnu" };
  if (room !== poll.room) return { ok: false, error: "Tu n'es pas dans la salle de ce sondage" };
  if (getVoteOf(poll.id, pseudo)) return { ok: false, error: "Tu as déjà voté pour ce sondage" };

  votes.push({ pollId: poll.id, pseudo, choice });
  return { ok: true };
}
