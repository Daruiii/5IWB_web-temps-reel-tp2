export const PORT = Number(process.env.PORT ?? 4000);
export const CLIENT_URL = process.env.CLIENT_URL ?? "http://localhost:3000";
export const HOST_TOKEN = process.env.HOST_TOKEN ?? "animateur-test";

export const ROOMS = ["Amphi", "Salle Lovelace", "Salle Turing"];

export function isRoom(room: unknown): room is string {
  return typeof room === "string" && ROOMS.includes(room);
}
