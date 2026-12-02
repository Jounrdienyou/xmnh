const express = require('express');
const cors = require('cors');

const app = express();

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

app.use(cors());
app.use(express.json());

const users = {
  hana: '1234',
  ysf: '1234'
};

const rooms = [
  { id: 'our-chat', name: 'Our Chat', subject: 'Science', limit: 10 }
];

const messagesByRoom = {
  'our-chat': [
    { id: 1, sender: 'System', text: 'Entered Our Chat', sys: true }
  ]
};

let nextMsgId = 2;

function ensureRoomState(roomId) {
  if (!messagesByRoom[roomId]) messagesByRoom[roomId] = [];
}

function addSystemMessage(roomId, text) {
  ensureRoomState(roomId);
  const msg = { id: nextMsgId++, sender: 'System', text, sys: true };
  messagesByRoom[roomId].push(msg);
  return msg;
}

app.get('/', (req, res) => {
  res.json({ ok: true, service: 'BLB Study Sync API' });
});

app.post('/api/signup', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
  const key = String(username).trim().toLowerCase();
  if (users[key]) return res.status(409).json({ error: 'User exists' });
  users[key] = String(password);
  res.json({ ok: true, username: key });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const key = String(username || '').trim().toLowerCase();
  if (users[key] && users[key] === String(password)) {
    return res.json({ ok: true, username: key });
  }
  res.status(401).json({ error: 'Invalid login' });
});

app.get('/api/rooms', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const list = q
    ? rooms.filter(r => r.name.toLowerCase().includes(q) || r.subject.toLowerCase().includes(q))
    : rooms;
  res.json({ rooms: list });
});

app.post('/api/rooms', (req, res) => {
  const name = String((req.body && req.body.name) || '').trim();
  const subject = String((req.body && req.body.subject) || 'Science').trim();
  const limit = Math.max(2, Math.min(50, Number(req.body && req.body.limit) || 10));
  if (!name) return res.status(400).json({ error: 'Room name required' });
  const room = { id: 'room-' + Date.now(), name, subject, limit };
  rooms.unshift(room);
  ensureRoomState(room.id);
  addSystemMessage(room.id, `Entered ${name}`);
  res.json({ room });
});

app.get('/api/messages', (req, res) => {
  const roomId = String(req.query.roomId || '');
  const after = Number(req.query.after || 0);
  const list = messagesByRoom[roomId] || [];
  const filtered = after ? list.filter(m => m.id > after) : list;
  res.json({ messages: filtered, allCount: list.length });
});

app.post('/api/messages', (req, res) => {
  const { roomId, sender, text } = req.body || {};
  const clean = String(text || '').trim();
  if (!roomId || !clean) return res.status(400).json({ error: 'Missing roomId or text' });
  ensureRoomState(roomId);
  const msg = {
    id: nextMsgId++,
    sender: String(sender || 'ysf'),
    text: clean
  };
  messagesByRoom[roomId].push(msg);
  res.json({ message: msg });
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, '0.0.0.0', () => console.log(`HTTP server running on :${PORT}`));
}
