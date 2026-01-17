import express from "express";
import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["https://YOURUSERNAME.github.io"], // or your full Pages origin
    methods: ["GET", "POST"]
  }
});

const games = new Map();

function getBoard(gameId) {
  const players = games.get(gameId) || new Map();
  return [...players.entries()]
    .map(([name, v]) => ({ name, score: v.score, qIndex: v.qIndex }))
    .sort((a, b) => (b.score - a.score) || (b.qIndex - a.qIndex));
}

io.on("connection", (socket) => {
  socket.on("joinGame", ({ gameId, playerName }) => {
    socket.join(gameId);
    if (!games.has(gameId)) games.set(gameId, new Map());
    const g = games.get(gameId);
    if (!g.has(playerName)) g.set(playerName, { score: 0, qIndex: 0 });
    io.to(gameId).emit("leaderboardUpdate", getBoard(gameId));
  });

  socket.on("scoreUpdate", ({ gameId, playerName, score, qIndex }) => {
    if (!games.has(gameId)) games.set(gameId, new Map());
    games.get(gameId).set(playerName, { score, qIndex });
    io.to(gameId).emit("leaderboardUpdate", getBoard(gameId));
  });
});

app.get("/", (req, res) => res.send("OK"));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Listening on", PORT));
