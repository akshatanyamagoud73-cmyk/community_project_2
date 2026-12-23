require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const complaintRoutes = require('./routes/complaints');
const adminRoutes = require('./routes/admin');
const { uploadDir } = require('./middleware/upload');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace-this')) {
  console.error('Set JWT_SECRET in backend/.env to a random value with at least 32 characters.');
  process.exit(1);
}

const app = express();
const port = Number(process.env.PORT) || 5000;
app.disable('x-powered-by');
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadDir, { fallthrough: false, maxAge: '1h' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) return res.status(400).json({ message: 'Request body contains invalid JSON.' });
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Image is too large. The maximum size is 5 MB.' });
  if (error.code === 'LIMIT_UNEXPECTED_FILE') return res.status(400).json({ message: 'Upload one image using the image field.' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({ message: status < 500 ? error.message : 'Something went wrong on the server.' });
});

app.listen(port, () => console.log(`Waste monitor API listening at http://localhost:${port}`));
