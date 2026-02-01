const User = require("../models/User");
const Report = require("../models/Report");
const { resetIfNeeded } = require("../middleware/reset");

const maleQueue = [];
const femaleQueue = [];
const anyQueue = [];
const rooms = require("./rooms");
const COOLDOWN = 15000;

function canJoin(user) {
  if (!user.lastMatched) return true;

  const diff = Date.now() - user.lastMatched;

  return diff > COOLDOWN;
}

function pushToQueue(q, data) {
  q.push(data);
}

function removeFromQueues(socketId) {
  [maleQueue, femaleQueue, anyQueue].forEach((q) => {
    const i = q.findIndex((x) => x.socketId === socketId);
    if (i !== -1) q.splice(i, 1);
  });
}

function tryMatch(io) {
  console.log(
    "tryMatch called - Male:",
    maleQueue.length,
    "Female:",
    femaleQueue.length,
    "Any:",
    anyQueue.length,
  );

  if (maleQueue.length && femaleQueue.length) {
    const m = maleQueue.shift();
    const f = femaleQueue.shift();
    console.log("Matching Male and Female!");
    match(io, m, f);
  } else if (anyQueue.length >= 2) {
    const u1 = anyQueue.shift();
    const u2 = anyQueue.shift();
    console.log("Matching two from Any queue!");
    match(io, u1, u2);
  } else {
    console.log("No match possible, waiting for more users...");
  }
}

function match(io, u1, u2) {
  try {
    console.log("Match function called!");
    const room = `room-${u1.socketId}-${u2.socketId}`;

    rooms.createRoom(room, [u1.socketId, u2.socketId]);
    console.log("Room created:", room);

    io.to(u1.socketId).emit("matched", {
      partner: u2.user,
      room,
    });

    io.to(u2.socketId).emit("matched", {
      partner: u1.user,
      room,
    });
    console.log("Matched events sent");

    if (u1.preference === "Male") u1.user.dailyUsage.male++;
    if (u1.preference === "Female") u1.user.dailyUsage.female++;

    if (u2.preference === "Male") u2.user.dailyUsage.male++;
    if (u2.preference === "Female") u2.user.dailyUsage.female++;

    u1.user.save();
    u2.user.save();
    console.log("User data saved");

    u1.user.lastMatched = Date.now();
    u2.user.lastMatched = Date.now();
  } catch (err) {
    console.error("Match function error:", err.message);
  }
}

module.exports = {
  joinQueue: async (io, socket, data) => {
    try {
      console.log("joinQueue starting...");
      const user = await User.findById(data.userId);

      if (!user) {
        console.error("User not found:", data.userId);
        socket.emit("error", { msg: "User not found" });
        return;
      }

      console.log("User found:", user._id);

      if (user.isBanned) {
        console.log("User is banned");
        socket.emit("banned", { msg: user.banReason });
        return;
      }

      if (user.reportCount >= 3) {
        user.isBanned = true;
        user.banReason = "Automatic ban due to multiple reports";
        await user.save();
        console.log("User auto-banned:", user._id);
        socket.emit("banned", { msg: "Banned due to community violations" });
        return;
      }

      resetIfNeeded(user);
      if (data.preference === "Male") {
        if (user.dailyUsage.male >= 5) {
          console.log("Daily limit reached for Male");
          socket.emit("limitReached", "Male");
          return;
        }
      }

      if (data.preference === "Female") {
        if (user.dailyUsage.female >= 5) {
          console.log("Daily limit reached for Female");
          socket.emit("limitReached", "Female");
          return;
        }
      }

      if (!canJoin(user)) {
        console.log("User on cooldown");
        socket.emit("cooldown", {
          wait: COOLDOWN / 1000,
        });

        return;
      }

      removeFromQueues(socket.id);

      const payload = {
        socketId: socket.id,
        user,
        preference: data.preference,
      };

      console.log("Adding to queue:", data.preference);

      if (data.preference === "Male") pushToQueue(maleQueue, payload);
      else if (data.preference === "Female") pushToQueue(femaleQueue, payload);
      else pushToQueue(anyQueue, payload);

      console.log(
        "Queue status - Male:",
        maleQueue.length,
        "Female:",
        femaleQueue.length,
        "Any:",
        anyQueue.length,
      );

      tryMatch(io);
    } catch (err) {
      console.error("joinQueue error:", err.message);
      socket.emit("error", { msg: "An error occurred" });
    }
  },

  leave: (socket) => {
    removeFromQueues(socket.id);
  },
};
