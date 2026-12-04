import { type AppServer, sendAnswer } from "./events";
import { openPoll } from "./polls";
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

    socket.on("poll:open", (data, reply) => {
      sendAnswer(reply, openPoll(data?.room, data?.question, data?.choices));
    });
  });
}
