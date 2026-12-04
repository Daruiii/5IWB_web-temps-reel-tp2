import type { Server, Socket } from "socket.io";
import type { Participant } from "./types";

export type Answer = { ok: true } | { ok: false; error: string };

export type ClientToServerEvents = {
  "join-room": (room: string, reply: (answer: Answer) => void) => void;
  "leave-room": (reply: (answer: Answer) => void) => void;
};

export type ServerToClientEvents = {
  rooms: (rooms: string[]) => void;
  presence: (data: { room: string; pseudos: Participant["pseudo"][] }) => void;
};

export type SocketData = {
  pseudo: Participant["pseudo"];
};

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export function sendAnswer(reply: ((answer: Answer) => void) | undefined, answer: Answer): void {
  if (typeof reply === "function") reply(answer);
}
