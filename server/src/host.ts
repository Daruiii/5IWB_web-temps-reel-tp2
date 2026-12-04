import { HOST_TOKEN, ROOMS } from "./config";
import { type AppServer, sendAnswer } from "./events";
import { closePoll, getPollState, getRoomStats, openPoll, scheduleEnd, sendPollState } from "./polls";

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

    socket.on("poll:close", (room, reply) => {
      const answer = closePoll(room);
      sendAnswer(reply, answer);
      if (answer.ok) sendPollState(io, room);
    });
  });
}
