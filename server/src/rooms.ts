import { isRoom } from "./config";
import type { Answer, AppSocket } from "./events";
import { getParticipant, pseudosInRoom } from "./participants";
import { sendRoomStats } from "./polls";

export function sendPresence(socket: AppSocket, room: string): void {
  socket.nsp.to(room).emit("room:presence", { room, pseudos: pseudosInRoom(room) });
  sendRoomStats(socket.nsp.server, room);
}

export function joinRoom(socket: AppSocket, room: unknown): Answer {
  const participant = getParticipant(socket.data.pseudo);
  if (!participant) return { ok: false, error: "Participant inconnu" };
  if (!isRoom(room)) return { ok: false, error: "Cette salle n'existe pas" };
  if (participant.room === room) return { ok: false, error: "Tu es déjà dans cette salle" };

  leaveRoom(socket);
  socket.join(room);
  participant.room = room;
  sendPresence(socket, room);
  return { ok: true };
}

export function leaveRoom(socket: AppSocket): Answer {
  const participant = getParticipant(socket.data.pseudo);
  if (!participant?.room) return { ok: false, error: "Tu n'es dans aucune salle" };

  const oldRoom = participant.room;
  socket.leave(oldRoom);
  participant.room = null;
  sendPresence(socket, oldRoom);
  return { ok: true };
}
