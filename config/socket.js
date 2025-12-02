// config/socket.js

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const {
  addParticipant,
  removeParticipantBySocket,
  getRoom,
  getParticipantInfo
} = require('./roomStore');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function setupSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: '*'
    }
  });

  io.on('connection', (socket) => {
    console.log('socket connected:', socket.id);

    socket.on('join_room', ({ roomId, token }) => {
      if (!roomId || !token) {
        socket.emit('error_message', { message: 'NO_ROOM_OR_TOKEN' });
        return;
      }

      let payload;
      try {
        payload = jwt.verify(token, JWT_SECRET);
      } catch (e) {
        socket.emit('error_message', { message: 'INVALID_TOKEN' });
        return;
      }

      const user = {
        id: payload.id,
        name: payload.name || payload.id
      };

      const room = getRoom(roomId);
      if (!room) {
        socket.emit('error_message', { message: 'NO_SUCH_ROOM' });
        return;
      }

      const result = addParticipant(roomId, socket.id, user);
      if (!result.ok) {
        if (result.error === 'ROOM_FULL') {
          socket.emit('room_full');
        } else {
          socket.emit('error_message', { message: result.error });
        }
        return;
      }

      socket.join(roomId);

      const others = result.participants.filter((p) => p.socketId !== socket.id);

      socket.emit('joined_room', {
        roomId,
        me: {
          socketId: socket.id,
          userId: user.id,
          name: user.name
        },
        participants: others
      });

      socket.to(roomId).emit('user_joined', {
        socketId: socket.id,
        userId: user.id,
        name: user.name
      });
    });

    socket.on('webrtc_offer', ({ to, sdp }) => {
      if (!to || !sdp) return;
      io.to(to).emit('webrtc_offer', {
        from: socket.id,
        sdp
      });
    });

    socket.on('webrtc_answer', ({ to, sdp }) => {
      if (!to || !sdp) return;
      io.to(to).emit('webrtc_answer', {
        from: socket.id,
        sdp
      });
    });

    socket.on('webrtc_ice_candidate', ({ to, candidate }) => {
      if (!to || !candidate) return;
      io.to(to).emit('webrtc_ice_candidate', {
        from: socket.id,
        candidate
      });
    });

    socket.on('chat_message', ({ roomId, text }) => {
      if (!roomId || !text) return;
      const info = getParticipantInfo(socket.id);
      const timestamp = new Date().toISOString();

      io.to(roomId).emit('chat_message', {
        fromSocketId: socket.id,
        userId: info?.userId || 'unknown',
        name: info?.name || '알 수 없음',
        text,
        timestamp
      });
    });

    socket.on('disconnect', () => {
      console.log('socket disconnected:', socket.id);
      const res = removeParticipantBySocket(socket.id);
      if (res && res.roomId) {
        io.to(res.roomId).emit('user_left', { socketId: socket.id });
      }
    });
  });
}

module.exports = { setupSocket };
