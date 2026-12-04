import type { Server, Socket } from "socket.io";
import type { PollState, RoomStats } from "./polls";
import type { Participant } from "./types";

export type Answer = { ok: true } | { ok: false; error: string };

export type ClientToServerEvents = {
  "room:join": (room: string, reply: (answer: Answer) => void) => void;
  "room:leave": (reply: (answer: Answer) => void) => void;
  "poll:vote": (data: { pollId: number; choice: string }, reply: (answer: Answer) => void) => void;
  "host:message": (data: { pseudo: string; text: string }, reply: (answer: Answer) => void) => void;
  "poll:close": (room: string, reply: (answer: Answer) => void) => void;
  "poll:open": (
    data: { room: string; question: string; choices: string[]; duration?: number },
    reply: (answer: Answer) => void,
  ) => void;
};

export type ServerToClientEvents = {
  rooms: (rooms: string[]) => void;
  "room:presence": (data: { room: string; pseudos: Participant["pseudo"][] }) => void;
  "poll:state": (state: PollState) => void;
  "poll:my-vote": (data: { pollId: number; choice: string }) => void;
  "room:stats": (stats: RoomStats) => void;
  "host:message": (data: { text: string }) => void;
};

export type SocketData = {
  pseudo: Participant["pseudo"];
};

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export function sendAnswer(reply: ((answer: Answer) => void) | undefined, answer: Answer): void {
  if (typeof reply === "function") reply(answer);
}
