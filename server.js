const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DB = path.join(__dirname, 'bookings.json');
const ADMIN_PASS = process.env.ADMIN_PASS || 'change-me-123';
const SLOTS = ['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];

function load() {
  try { return JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) { return []; }
}
function save(list) { fs.writeFileSync(DB, JSON.stringify(list, null, 2)); }

app.get('/api/slots', (req, res) => {
  const date = req.query.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'bad date' });
  const taken = load().filter(b => b.date === date).map(b => b.time);
  res.json(SLOTS.map(t => ({ time: t, free: !taken.includes(t) })));
});

app.post('/api/book', (req, res) => {
  const { name, phone, service, date, time } = req.body || {};
  if (!name || !phone || !date || !time) return res.status(400).json({ error: 'اكمل كل الخانات' });
  if (!SLOTS.includes(time)) return res.status(400).json({ error: 'وقت غير صحيح' });
  const list = load();
  if (list.some(b => b.date === date && b.time === time)) return res.status(409).json({ error: 'الموعد محجوز، اختر وقت ثاني' });
  const booking = { id: Date.now(), name: String(name).slice(0, 80), phone: String(phone).slice(0, 20), service: String(service || '').slice(0, 80), date, time };
  list.push(booking);
  save(list);
  res.json({ ok: true });
});

app.get('/api/admin/bookings', (req, res) => {
  if (req.headers['x-pass'] !== ADMIN_PASS) return res.status(401).json({ error: 'unauthorized' });
  res.json(load().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
});

app.delete('/api/admin/bookings/:id', (req, res) => {
  if (req.headers['x-pass'] !== ADMIN_PASS) return res.status(401).json({ error: 'unauthorized' });
  save(load().filter(b => String(b.id) !== req.params.id));
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('running on ' + PORT));
