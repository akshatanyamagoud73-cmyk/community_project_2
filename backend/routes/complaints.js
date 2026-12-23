const express = require('express');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { imageUpload, removeUploadedFile, hasValidImageSignature } = require('../middleware/upload');

const router = express.Router();
const categories = ['Household waste', 'Construction debris', 'Plastic waste', 'Overflowing bin', 'Other'];
const statuses = ['Submitted', 'Pending', 'In Progress', 'Resolved', 'Rejected'];
const fields = `c.id, c.user_id, c.title, c.description, c.category, c.image, c.latitude, c.longitude,
  c.address, c.status, c.admin_response, c.created_at, c.updated_at, u.name AS reporter_name`;
const imagePath = (file) => file ? `/uploads/${file}` : null;
const numberInRange = (value, min, max) => value !== '' && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max;

// Public map data contains only complaint information and no reporter identity or contact details.
router.get('/map', (_req, res) => {
  const complaints = db.prepare(`SELECT id, title, description, category, image, latitude, longitude, address, status, created_at FROM complaints ORDER BY created_at DESC`).all();
  return res.json({ complaints: complaints.map((c) => ({ ...c, image: imagePath(c.image) })) });
});

router.post('/', authenticate, imageUpload.single('image'), (req, res, next) => {
  try {
    if (!hasValidImageSignature(req.file)) {
      removeUploadedFile(req.file?.filename);
      return res.status(400).json({ message: 'The uploaded file is not a valid JPG, PNG, or WebP image.' });
    }
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const category = String(req.body.category || '').trim();
    const address = String(req.body.address || '').trim();
    const { latitude, longitude } = req.body;
    const invalid = title.length < 4 || title.length > 120 || description.length < 10 || description.length > 3000
      || !categories.includes(category) || address.length < 3 || address.length > 250
      || !numberInRange(latitude, -90, 90) || !numberInRange(longitude, -180, 180);
    if (invalid) {
      removeUploadedFile(req.file?.filename);
      return res.status(400).json({ message: 'Check the title, description, category, address, and map coordinates.' });
    }
    const result = db.prepare(`INSERT INTO complaints (user_id, title, description, category, image, latitude, longitude, address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(req.user.id, title, description, category, req.file?.filename || null, Number(latitude), Number(longitude), address);
    const complaint = db.prepare(`SELECT ${fields} FROM complaints c JOIN users u ON u.id = c.user_id WHERE c.id = ?`).get(result.lastInsertRowid);
    return res.status(201).json({ complaint: { ...complaint, image: imagePath(complaint.image) } });
  } catch (error) { removeUploadedFile(req.file?.filename); return next(error); }
});

router.get('/', authenticate, (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const conditions = [];
  const params = [];
  if (req.user.role !== 'admin') { conditions.push('c.user_id = ?'); params.push(req.user.id); }
  if (search && /^\d+$/.test(search)) { conditions.push('c.id = ?'); params.push(Number(search)); }
  else if (search) { conditions.push('(c.title LIKE ? OR c.address LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  if (status && statuses.includes(status)) { conditions.push('c.status = ?'); params.push(status); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const complaints = db.prepare(`SELECT ${fields} FROM complaints c JOIN users u ON u.id = c.user_id ${where} ORDER BY c.created_at DESC`).all(...params);
  return res.json({ complaints: complaints.map((c) => ({ ...c, image: imagePath(c.image) })) });
});

router.get('/:id', authenticate, (req, res) => {
  const complaint = db.prepare(`SELECT ${fields} FROM complaints c JOIN users u ON u.id = c.user_id WHERE c.id = ?`).get(Number(req.params.id));
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });
  if (req.user.role !== 'admin' && complaint.user_id !== req.user.id) return res.status(403).json({ message: 'You can only view your own complaint.' });
  return res.json({ complaint: { ...complaint, image: imagePath(complaint.image) } });
});

router.put('/:id', authenticate, imageUpload.single('image'), (req, res, next) => {
  try {
    if (!hasValidImageSignature(req.file)) {
      removeUploadedFile(req.file?.filename);
      return res.status(400).json({ message: 'The uploaded file is not a valid JPG, PNG, or WebP image.' });
    }
    const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(Number(req.params.id));
    if (!complaint) { removeUploadedFile(req.file?.filename); return res.status(404).json({ message: 'Complaint not found.' }); }
    if (req.user.role !== 'admin' && complaint.user_id !== req.user.id) { removeUploadedFile(req.file?.filename); return res.status(403).json({ message: 'You can only edit your own complaint.' }); }
    if (req.user.role !== 'admin' && !['Submitted', 'Pending'].includes(complaint.status)) { removeUploadedFile(req.file?.filename); return res.status(409).json({ message: 'This complaint can no longer be edited.' }); }
    const title = String(req.body.title ?? complaint.title).trim();
    const description = String(req.body.description ?? complaint.description).trim();
    const category = String(req.body.category ?? complaint.category).trim();
    const address = String(req.body.address ?? complaint.address).trim();
    const latitude = req.body.latitude ?? complaint.latitude;
    const longitude = req.body.longitude ?? complaint.longitude;
    if (title.length < 4 || title.length > 120 || description.length < 10 || description.length > 3000 || !categories.includes(category)
      || address.length < 3 || address.length > 250 || !numberInRange(latitude, -90, 90) || !numberInRange(longitude, -180, 180)) {
      removeUploadedFile(req.file?.filename);
      return res.status(400).json({ message: 'Check the title, description, category, address, and map coordinates.' });
    }
    const image = req.file?.filename || complaint.image;
    db.prepare(`UPDATE complaints SET title = ?, description = ?, category = ?, address = ?, latitude = ?, longitude = ?, image = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(title, description, category, address, Number(latitude), Number(longitude), image, complaint.id);
    if (req.file && complaint.image) removeUploadedFile(complaint.image);
    const updated = db.prepare(`SELECT ${fields} FROM complaints c JOIN users u ON u.id = c.user_id WHERE c.id = ?`).get(complaint.id);
    return res.json({ complaint: { ...updated, image: imagePath(updated.image) } });
  } catch (error) { removeUploadedFile(req.file?.filename); return next(error); }
});

router.delete('/:id', authenticate, (req, res) => {
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(Number(req.params.id));
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });
  if (req.user.role !== 'admin' && complaint.user_id !== req.user.id) return res.status(403).json({ message: 'You can only delete your own complaint.' });
  if (req.user.role !== 'admin' && !['Submitted', 'Pending'].includes(complaint.status)) return res.status(409).json({ message: 'Only submitted or pending complaints can be deleted.' });
  db.prepare('DELETE FROM complaints WHERE id = ?').run(complaint.id);
  removeUploadedFile(complaint.image);
  return res.json({ message: 'Complaint deleted.' });
});

module.exports = router;
