
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { randomInt } = require("crypto");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const rooms = new Map();

app.get("/", (req, res) => {
  res.send("雀華 Online Server is running!");
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

function updateRoom(code) {
  const room = rooms.get(code);
  if (room) {
    io.to(code).emit("roomUpdate", room);
  }
}

io.on("connection", (socket) => {

  console.log("Player connected:", socket.id);

  function fail(message) {
    socket.emit("roomError", message);
  }

  // ルーム作成
  socket.on("createRoom", (name) => {
    if (socket.data.room) return fail("既に参加しています");

    let code;
    do {
      code = randomInt(100000, 1000000).toString();
    } while (rooms.has(code));

    rooms.set(code, {
      code,
      host: socket.id,
      started: false,
      players: [{
        id: socket.id,
        name: String(name || "雀士").slice(0, 20),
        ready: false
      }]
    });

    socket.join(code);
    socket.data.room = code;
    socket.emit("roomCreated", code);
    updateRoom(code);
  });

  // ルーム参加
  socket.on("joinRoom", (data) => {
    if (!data || socket.data.room) return;

    const code = String(data.code);
    const room = rooms.get(code);

    if (!room) return fail("ルームがありません");
    if (room.started) return fail("対局中です");
    if (room.players.length >= 4) {
      return fail("満員です");
    }

    room.players.push({
      id: socket.id,
      name: String(data.name || "雀士").slice(0, 20),
      ready: false
    });

    socket.join(code);
    socket.data.room = code;
    socket.emit("roomJoined", code);
    updateRoom(code);
  });

  // 準備完了・解除
  socket.on("ready", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room || room.started) return;

    const player = room.players.find(
      p => p.id === socket.id
    );

    if (player) {
      player.ready = !player.ready;
      updateRoom(code);
    }
  });

  // 対局開始通知
  socket.on("startGame", () => {
    const code = socket.data.room;
    const room = rooms.get(code);

    if (!room || room.started) return;
    if (room.host !== socket.id) return;

    if (room.players.length !== 4) {
      return fail("4人必要です");
    }

    if (!room.players.every(p => p.ready)) {
      return fail("全員の準備が必要です");
    }

    room.started = true;

    io.to(code).emit("gameStarted", {
      players: room.players
    });

    updateRoom(code);
  });

  // 切断・退出処理
  function leaveRoom() {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room) return;

    room.players = room.players.filter(
      p => p.id !== socket.id
    );

    socket.leave(code);
    delete socket.data.room;

    if (room.players.length === 0) {
      rooms.delete(code);
      return;
    }

    if (room.started) {
      room.started = false;
      io.to(code).emit("gameAborted");
    }

    if (room.host === socket.id) {
      room.host = room.players[0].id;
    }

    room.players.forEach(p => {
      p.ready = false;
    });

    updateRoom(code);
  }

  socket.on("leaveRoom", leaveRoom);
  socket.on("disconnect", leaveRoom);

});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
