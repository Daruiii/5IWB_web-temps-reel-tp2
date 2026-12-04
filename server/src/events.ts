import type { Participant } from "./types";

export type ClientToServerEvents = Record<string, never>;

export type ServerToClientEvents = Record<string, never>;

export type SocketData = {
  pseudo: Participant["pseudo"];
};
