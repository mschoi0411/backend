// config/roomStore.js

const MAX_CAPACITY = 3;

// roomId -> { id, title, ownerId, capacity, participants: Map(socketId -> { id, name }) }
const rooms = new Map();

// socketId -> roomId
const socketToRoom = new Map();

function generateRoomId() {
  return Math.random().toString(36).slice(2, 10);
}

function createRoom(title, ownerId) {
  const id = generateRoomId();
  const room = {
    id,
    title: title || '새 방',
    ownerId: ownerId || null,
    capacity: MAX_CAPACITY,
    participants: new Map()
  };
  rooms.set(id, room);
  return room;
}

function getRoom(roomId) {
  return rooms.get(roomId) || null;
}

function listRooms() {
  return Array.from(rooms.values()).map((room) => ({
    id: room.id,
    title: room.title,
    participants: room.participants.size,
    capacity: room.capacity,
    joinable: room.participants.size < room.capacity
  }));
}

function addParticipant(roomId, socketId, user) {
  const room = rooms.get(roomId);
  if (!room) return { ok: false, error: 'NO_ROOM' };
  if (room.participants.size >= room.capacity) {
    return { ok: false, error: 'ROOM_FULL' };
  }
  room.participants.set(socketId, { id: user.id, name: user.name });
  socketToRoom.set(socketId, roomId);
  return {
    ok: true,
    room,
    participants: snapshotParticipants(room)
  };
}

function removeParticipantBySocket(socketId) {
  const roomId = socketToRoom.get(socketId);
  if (!roomId) return null;
  const room = rooms.get(roomId);
  socketToRoom.delete(socketId);
  if (!room) return null;

  room.participants.delete(socketId);
  const snapshot = snapshotParticipants(room);

  if (room.participants.size === 0) {
    rooms.delete(roomId);
  }

  return { roomId, room, participants: snapshot };
}

function getParticipantInfo(socketId) {
  const roomId = socketToRoom.get(socketId);
  if (!roomId) return null;
  const room = rooms.get(roomId);
  if (!room) return null;
  const user = room.participants.get(socketId);
  if (!user) return null;
  return {
    roomId,
    userId: user.id,
    name: user.name
  };
}

function snapshotParticipants(room) {
  return Array.from(room.participants.entries()).map(([socketId, user]) => ({
    socketId,
    userId: user.id,
    name: user.name
  }));
}

module.exports = {
  MAX_CAPACITY,
  rooms,
  socketToRoom,
  createRoom,
  getRoom,
  listRooms,
  addParticipant,
  removeParticipantBySocket,
  getParticipantInfo,
  snapshotParticipants
};
