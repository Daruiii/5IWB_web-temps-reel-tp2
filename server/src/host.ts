import { type AppServer, sendAnswer } from "./events";
import { getPollState, openPoll, sendPollState } from "./polls";
import { ROOMS } from "./rooms";

const HOST_TOKEN = process.env.HOST_TOKEN ?? "animateur-test";

export function setupHost(io: AppServer): void {
  const host = io.of("/host");

  host.use((socket, next) => {
    if (socket.handshake.auth.token !== HOST_TOKEN) return next(new Error("Token animateur invalide"));
    next();
  });

  host.on("connection", (socket) => {
    console.log("animateur connecté");
    socket.emit("rooms", ROOMS);
    for (const room of ROOMS) socket.emit("poll:state", getPollState(room));

    socket.on("poll:open", (data, reply) => {
      const answer = openPoll(data?.room, data?.question, data?.choices);
      sendAnswer(reply, answer);
      if (answer.ok) sendPollState(io, data.room);
    });
  });
}
