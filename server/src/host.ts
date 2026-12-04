import { HOST_TOKEN, ROOMS } from "./config";
import { type Answer, type AppServer, sendAnswer } from "./events";
import { getParticipant, getSocketId } from "./participants";
import { closePoll, getPollState, getRoomStats, openPoll, scheduleEnd, sendPollState } from "./polls";

function sendPrivateMessage(io: AppServer, pseudo: unknown, text: unknown): Answer {
  if (typeof text !== "string" || text.trim() === "") return { ok: false, error: "Le message est vide" };

  const participant = typeof pseudo === "string" ? getParticipant(pseudo) : undefined;
  const socketId = participant?.room ? getSocketId(participant.pseudo) : undefined;
  if (!socketId) return { ok: false, error: "Ce participant n'est dans aucune salle" };

  io.to(socketId).emit("host:message", { text: text.trim() });
  return { ok: true };
}

export function setupHost(io: AppServer): void {
  const host = io.of("/host");

  host.use((socket, next) => {
    if (socket.handshake.auth.token !== HOST_TOKEN) return next(new Error("Token animateur invalide"));
    next();
  });

  host.on("connection", (socket) => {
    console.log("animateur connecté");
    socket.emit("rooms", ROOMS);
    for (const room of ROOMS) {
      socket.emit("poll:state", getPollState(room));
      socket.emit("room:stats", getRoomStats(room));
    }

    socket.on("poll:open", (data, reply) => {
      const answer = openPoll(data?.room, data?.question, data?.choices, data?.duration);
      sendAnswer(reply, answer);
      if (!answer.ok) return;

      sendPollState(io, data.room);
      scheduleEnd(io, data.room);
    });

    socket.on("host:message", (data, reply) => {
      sendAnswer(reply, sendPrivateMessage(io, data?.pseudo, data?.text));
    });

    socket.on("poll:close", (room, reply) => {
      const answer = closePoll(room);
      sendAnswer(reply, answer);
      if (answer.ok) sendPollState(io, room);
    });
  });
}
