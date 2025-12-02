const jwt = require('jsonwebtoken');

const { JWT_SECRET = 'dev_secret_change_me' } = process.env;

function extractToken(req) {
  const h = req.headers['authorization'] || '';
  if (!h.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim();
}

function authRequired(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ ok:false, error: 'NO_TOKEN' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch (e) {
    return res.status(401).json({ ok:false, error: 'INVALID_TOKEN' });
  }
}

module.exports = { authRequired };
