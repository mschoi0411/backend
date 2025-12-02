// routes/home.js

const express = require('express');
const path = require('path');
const { authRequired } = require('../middleware/auth');
const { listRooms, createRoom } = require('../config/roomStore');

module.exports = function () {
  const router = express.Router();

  // 현재 로그인 사용자 정보
  router.get('/api/me', authRequired, (req, res) => {
    const { id, name } = req.user || {};
    return res.json({ ok: true, id, name });
  });

  // 방 목록
  router.get('/api/rooms', authRequired, (req, res) => {
    const rooms = listRooms();
    return res.json({ ok: true, rooms });
  });

  // 방 생성
  router.post('/api/rooms', authRequired, (req, res) => {
    const { title } = req.body || {};
    if (!title || !title.trim()) {
      return res.status(400).json({ ok: false, error: 'EMPTY_TITLE' });
    }
    const room = createRoom(title.trim(), req.user?.id);
    return res.json({ ok: true, room });
  });

  // 홈 페이지
  router.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'home.html'));
  });

  // 방 페이지
  router.get('/room', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'room.html'));
  });

  return router;
};
