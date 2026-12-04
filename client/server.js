const path = require("node:path");
const express = require("express");

const PORT = Number(process.env.PORT ?? 3000);
const SERVER_URL = process.env.SERVER_URL ?? "http://localhost:4000";

const app = express();

app.get("/config.js", (_req, res) => {
  res.type("application/javascript").send(`const SERVER_URL = ${JSON.stringify(SERVER_URL)};`);
});
app.use("/lib", express.static(path.join(__dirname, "node_modules/socket.io-client/dist")));
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`Client sur http://localhost:${PORT}`);
});
