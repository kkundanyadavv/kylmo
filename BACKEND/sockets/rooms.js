const rooms = {};

function createRoom(roomId, users) {
  rooms[roomId] = {
    users,
    messages: [],
  };
}

function addMessage(roomId, msg) {
  if (!rooms[roomId]) return;

  rooms[roomId].messages.push(msg);
}

function getMessages(roomId) {
  return rooms[roomId]?.messages || [];
}

function deleteRoom(roomId) {
  delete rooms[roomId];
}

module.exports = {
  createRoom,
  addMessage,
  getMessages,
  deleteRoom,
};
