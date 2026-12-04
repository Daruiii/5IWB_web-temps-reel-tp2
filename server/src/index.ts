import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";

const PORT = Number(process.env.PORT ?? 4000);
const CLIENT_URL = process.env.CLIENT_URL ?? "http://localhost:3000";

const app = express();
app.get("/", (_req, res) => {
  res.send("Serveur de sondages en ligne");
});

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: CLIENT_URL } });

io.on("connection", (socket) => {
  console.log("connexion", socket.id);
});

httpServer.listen(PORT, () => {
  console.log(`Serveur sur http://localhost:${PORT}`);
});
