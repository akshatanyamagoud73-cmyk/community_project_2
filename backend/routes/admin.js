const express = require('express');
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();
const statuses = ['Submitted', 'Pending', 'In Progress', 'Resolved', 'Rejected'];
const fields = `c.id, c.user_id, c.title, c.description, c.category, c.image, c.latitude, c.longitude, c.address,
  c.status, c.admin_response, c.created_at, c.updated_at, u.name AS reporter_name, u.email AS reporter_email, u.phone AS reporter_phone`;

router.use(authenticate, requireAdmin);

router.get('/dashboard', (_req, res) => {
  const total = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count;
  const counts = Object.fromEntries(statuses.map((status) => [status, status === 'Pending'
    ? db.prepare("SELECT COUNT(*) AS count FROM complaints WHERE status IN ('Submitted', 'Pending')").get().count
    : db.prepare('SELECT COUNT(*) AS count FROM complaints WHERE status = ?').get(status).count]));
  const users = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'citizen'").get().count;
  return res.json({ total, users, counts });
});

router.get('/complaints', (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const conditions = [];
  const params = [];
  if (search) {
    if (/^\d+$/.test(search)) { conditions.push('c.id = ?'); params.push(Number(search)); }
    else { conditions.push('(c.title LIKE ? OR c.address LIKE ? OR u.name LIKE ? OR u.email LIKE ?)'); params.push(...Array(4).fill(`%${search}%`)); }
  }
  if (statuses.includes(status)) { conditions.push('c.status = ?'); params.push(status); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const complaints = db.prepare(`SELECT ${fields} FROM complaints c JOIN users u ON u.id = c.user_id ${where} ORDER BY c.created_at DESC`).all(...params);
  return res.json({ complaints: complaints.map((c) => ({ ...c, image: c.image ? `/uploads/${c.image}` : null })) });
});

router.put('/complaints/:id/status', (req, res) => {
  const status = String(req.body.status || '');
  const response = String(req.body.admin_response || '').trim();
  if (!statuses.includes(status)) return res.status(400).json({ message: 'Choose a valid complaint status.' });
  if (response.length > 1000) return res.status(400).json({ message: 'Administrative response must be 1,000 characters or fewer.' });
  const result = db.prepare('UPDATE complaints SET status = ?, admin_response = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(status, response, Number(req.params.id));
  if (!result.changes) return res.status(404).json({ message: 'Complaint not found.' });
  const complaint = db.prepare(`SELECT ${fields} FROM complaints c JOIN users u ON u.id = c.user_id WHERE c.id = ?`).get(Number(req.params.id));
  return res.json({ complaint: { ...complaint, image: complaint.image ? `/uploads/${complaint.image}` : null } });
});

router.get('/users', (_req, res) => {
  const users = db.prepare(`SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at, COUNT(c.id) AS complaint_count
    FROM users u LEFT JOIN complaints c ON c.user_id = u.id WHERE u.role = 'citizen'
    GROUP BY u.id ORDER BY u.created_at DESC`).all();
  return res.json({ users });
});

module.exports = router;
