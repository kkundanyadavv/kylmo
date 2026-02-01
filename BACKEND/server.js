require("dotenv").config();
const rooms = require("./sockets/rooms");
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const matchEngine = require("./sockets/match");
const { logActivity } = require("./middleware/logging");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: "Too many requests, please try again later",
});

const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 100,
});

app.use("/api/auth", authLimiter);
app.use("/api/", generalLimiter);
app.use(logActivity);

app.use("/api/report", require("./routes/report"));
app.use("/api/admin", require("./routes/admin"));

connectDB();

app.use("/api/auth", require("./routes/auth"));

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  socket.on("joinQueue", (data) => {
    console.log("joinQueue received:", { socketId: socket.id, data });
    matchEngine.joinQueue(io, socket, data);
  });

  socket.on("leaveQueue", () => {
    console.log("leaveQueue:", socket.id);
    matchEngine.leave(socket);
  });

  socket.on("joinRoom", (room) => {
    socket.join(room);

    const msgs = rooms.getMessages(room);

    socket.emit("oldMessages", msgs);
  });

  socket.on("sendMessage", (data) => {
    console.log("Message received:", {
      from: data.from,
      room: data.room,
      msg: data.msg,
    });

    rooms.addMessage(data.room, data);

    io.to(data.room).emit("message", data);

    console.log("Message broadcasted to room:", data.room);
  });

  socket.on("leaveRoom", (room) => {
    socket.leave(room);

    rooms.deleteRoom(room);
  });

  socket.on("disconnect", () => {
    matchEngine.leave(socket);
  });
});

app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  res.status(err.status || 500).json({
    msg: process.env.NODE_ENV === "production" ? "Server error" : err.message,
  });
});

server.listen(5000, () => {
  console.log("Backend running on 5000");
});
