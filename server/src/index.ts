import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
import { type AppServer, sendAnswer } from "./events";
import { setupHost } from "./host";
import { addParticipant, checkPseudo, getParticipant, removeParticipant } from "./participants";
import { castVote, getPollState, sendPollState } from "./polls";
import { joinRoom, leaveRoom, ROOMS } from "./rooms";

const PORT = Number(process.env.PORT ?? 4000);
const CLIENT_URL = process.env.CLIENT_URL ?? "http://localhost:3000";

const app = express();
app.get("/", (_req, res) => {
  res.send("Serveur de sondages en ligne");
});

const httpServer = createServer(app);
const io: AppServer = new Server(httpServer, { cors: { origin: CLIENT_URL } });

io.use((socket, next) => {
  const pseudo: unknown = socket.handshake.auth.pseudo;
  const error = checkPseudo(pseudo);
  if (error) return next(new Error(error));

  socket.data.pseudo = String(pseudo).trim();
  addParticipant(socket.data.pseudo);
  next();
});

io.on("connection", (socket) => {
  console.log(`${socket.data.pseudo} est connecté`);
  socket.emit("rooms", ROOMS);

  socket.on("room:join", (room, reply) => {
    const answer = joinRoom(socket, room);
    sendAnswer(reply, answer);
    if (answer.ok) socket.emit("poll:state", getPollState(room));
  });

  socket.on("poll:vote", (data, reply) => {
    const room = getParticipant(socket.data.pseudo)?.room ?? null;
    const answer = castVote(socket.data.pseudo, room, data?.pollId, data?.choice);
    sendAnswer(reply, answer);
    if (answer.ok && room) sendPollState(io, room);
  });

  socket.on("room:leave", (reply) => {
    sendAnswer(reply, leaveRoom(socket));
  });

  socket.on("disconnect", () => {
    leaveRoom(socket);
    removeParticipant(socket.data.pseudo);
    console.log(`${socket.data.pseudo} est parti`);
  });
});

setupHost(io);

httpServer.listen(PORT, () => {
  console.log(`Serveur sur http://localhost:${PORT}`);
});
