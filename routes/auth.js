const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');

const { JWT_SECRET = 'dev_secret_change_me', JWT_EXPIRES_IN = '1h' } = process.env;

module.exports = function() {
  const router = express.Router();

  // ID 중복 확인
  router.get('/api/users/exists', async (req, res) => {
    const id = (req.query.id || '').trim();
    if (!id) return res.json({ ok: false, exists: false, reason: 'EMPTY_ID' });
    try {
      const pool = await getPool();
      const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
      return res.json({ ok: true, exists: rows.length > 0 });
    } catch (e) {
      return res.status(500).json({ ok:false, error: 'DB_ERROR' });
    }
  });

  // 회원가입
  router.post('/register', async (req, res) => {
    try {
      const { id, password, name } = req.body || {};
      if (!id || !password) return res.status(400).json({ ok:false, error: 'INVALID_INPUT' });

      const pool = await getPool();
      const [dup] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
      if (dup.length) return res.status(409).json({ ok:false, error: 'DUPLICATED_ID' });

      const hash = await bcrypt.hash(password, 10);
      await pool.query('INSERT INTO users (id, password_hash, name) VALUES (?, ?, ?)', [id, hash, name || null]);

      const token = jwt.sign({ id, name: name || id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      return res.status(201).json({ ok:true, token });
    } catch (e) {
      return res.status(500).json({ ok:false, error: 'DB_ERROR' });
    }
  });

  // 로그인
  router.post('/login', async (req, res) => {
    try {
      const { id, password } = req.body || {};
      if (!id || !password) return res.status(400).json({ ok:false, error: 'INVALID_INPUT' });
      const pool = await getPool();
      const [rows] = await pool.query('SELECT id, password_hash, name FROM users WHERE id = ?', [id]);
      if (!rows.length) return res.status(401).json({ ok:false, error: 'INVALID_CREDENTIALS' });

      const user = rows[0];
      const ok = await bcrypt.compare(password, user.password_hash || '');
      if (!ok) return res.status(401).json({ ok:false, error: 'INVALID_CREDENTIALS' });

      const token = jwt.sign({ id: user.id, name: user.name || user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      return res.json({ ok:true, token });
    } catch (e) {
      return res.status(500).json({ ok:false, error: 'DB_ERROR' });
    }
  });

  // 로그아웃 (클라이언트 토큰 삭제 유도)
  router.get('/logout', (req, res) => {
    return res.status(204).send();
  });

  return router;
};
