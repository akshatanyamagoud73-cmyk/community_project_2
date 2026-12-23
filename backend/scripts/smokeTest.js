require('dotenv').config();
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const db = require('../config/database');
const { removeUploadedFile } = require('../middleware/upload');

const apiBase = (process.argv[2] || 'http://127.0.0.1:5000/api').replace(/\/$/, '');
const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const citizenEmail = `smoke-citizen-${stamp}@example.test`;
const otherEmail = `smoke-other-${stamp}@example.test`;
const adminEmail = `smoke-admin-${stamp}@example.test`;
const headers = (token) => ({ Authorization: `Bearer ${token}` });
const check = (name, passed, detail = '') => {
  assert.ok(passed, detail ? `${name}: ${detail}` : name);
  console.log(`PASS ${name}`);
};

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, options);
  let data = {};
  try { data = await response.json(); } catch { /* Empty response bodies are fine. */ }
  return { response, data };
}

async function register(email, name) {
  const { response, data } = await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, phone: '9876543210', password: 'StrongPass123' }),
  });
  assert.equal(response.status, 201, data.message || `Registration returned ${response.status}`);
  return data;
}

let citizenId;
let otherId;
let adminId;
let complaintId;

(async () => {
  try {
    const citizen = await register(citizenEmail, 'Smoke Test Citizen');
    citizenId = citizen.user.id;
    check('citizen registration', citizen.user.role === 'citizen' && Boolean(citizen.token));

    const login = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: citizenEmail, password: 'StrongPass123' }),
    });
    check('citizen login', login.response.status === 200 && login.data.user.id === citizenId);

    const me = await request('/auth/me', { headers: headers(citizen.token) });
    check('authenticated session lookup', me.response.status === 200 && me.data.user.email === citizenEmail);

    const form = new FormData();
    form.set('title', 'Overflowing bins by the park');
    form.set('description', 'Several bags and loose plastic have been left beside the public bins.');
    form.set('category', 'Overflowing bin');
    form.set('latitude', '12.9716');
    form.set('longitude', '77.5946');
    form.set('address', 'Central Park entrance');
    form.set('image', new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/bmkAAAAASUVORK5CYII=', 'base64')], { type: 'image/png' }), 'smoke.png');
    const submitted = await request('/complaints', { method: 'POST', headers: headers(citizen.token), body: form });
    assert.equal(submitted.response.status, 201, submitted.data.message || `Complaint returned ${submitted.response.status}`);
    complaintId = submitted.data.complaint.id;
    check('complaint saved with uploaded image and coordinates', Boolean(submitted.data.complaint.image) && submitted.data.complaint.latitude === 12.9716);

    const ownReports = await request('/complaints', { headers: headers(citizen.token) });
    check('citizen can list own reports', ownReports.response.status === 200 && ownReports.data.complaints.some((item) => item.id === complaintId));
    const map = await request('/complaints/map');
    check('public map includes the actual report location', map.response.status === 200 && map.data.complaints.some((item) => item.id === complaintId));
    const image = await fetch(`http://localhost:${new URL(apiBase).port || '5000'}${submitted.data.complaint.image}`);
    check('uploaded image is served by the backend', image.status === 200 && (image.headers.get('content-type') || '').startsWith('image/'));
    const fakeImage = new FormData();
    fakeImage.set('title', 'A fake image upload check');
    fakeImage.set('description', 'This text file is pretending to be an image.');
    fakeImage.set('category', 'Other');
    fakeImage.set('latitude', '12.9716');
    fakeImage.set('longitude', '77.5946');
    fakeImage.set('address', 'Park test area');
    fakeImage.set('image', new Blob(['not a PNG file'], { type: 'image/png' }), 'fake.png');
    const rejectedFile = await request('/complaints', { method: 'POST', headers: headers(citizen.token), body: fakeImage });
    check('backend rejects a file with a false image type', rejectedFile.response.status === 400);

    const other = await register(otherEmail, 'Other Smoke Citizen');
    otherId = other.user.id;
    const privateReport = await request(`/complaints/${complaintId}`, { headers: headers(other.token) });
    check('citizen cannot view another citizen’s private complaint', privateReport.response.status === 403);
    const adminDenied = await request('/admin/dashboard', { headers: headers(citizen.token) });
    check('citizen cannot access administrator endpoints', adminDenied.response.status === 403);

    const password = await bcrypt.hash('VeryStrongAdmin123', 12);
    const insertedAdmin = db.prepare("INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, 'admin')")
      .run('Smoke Test Administrator', adminEmail, '9876543211', password);
    adminId = insertedAdmin.lastInsertRowid;
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: 'VeryStrongAdmin123' }),
    });
    const adminToken = adminLogin.data.token;
    check('administrator login', adminLogin.response.status === 200 && adminLogin.data.user.role === 'admin');
    const tokenClaims = JSON.parse(Buffer.from(adminToken.split('.')[1], 'base64url').toString('utf8'));
    check('administrator token carries administrator role', tokenClaims.role === 'admin', JSON.stringify(tokenClaims));

    const dashboard = await request('/admin/dashboard', { headers: headers(adminToken) });
    check('administrator dashboard totals include newly submitted work', dashboard.response.status === 200 && dashboard.data.total >= 1 && dashboard.data.users >= 2 && dashboard.data.counts.Pending >= 1, `HTTP ${dashboard.response.status}; ${JSON.stringify(dashboard.data)}`);
    const users = await request('/admin/users', { headers: headers(adminToken) });
    check('administrator can view registered citizens', users.response.status === 200 && users.data.users.some((item) => item.id === citizenId));
    const update = await request(`/admin/complaints/${complaintId}/status`, {
      method: 'PUT',
      headers: { ...headers(adminToken), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'In Progress', admin_response: 'A collection crew is scheduled.' }),
    });
    check('administrator can update status and response', update.response.status === 200 && update.data.complaint.status === 'In Progress');
    const tracked = await request(`/complaints/${complaintId}`, { headers: headers(citizen.token) });
    check('administrator update appears in citizen tracking', tracked.response.status === 200 && tracked.data.complaint.admin_response === 'A collection crew is scheduled.');

    const deleted = await request(`/complaints/${complaintId}`, { method: 'DELETE', headers: headers(adminToken) });
    check('administrator can delete a report', deleted.response.status === 200);
    complaintId = undefined;
  } finally {
    if (complaintId) {
      const remaining = db.prepare('SELECT image FROM complaints WHERE id = ?').get(complaintId);
      if (remaining?.image) removeUploadedFile(remaining.image);
      db.prepare('DELETE FROM complaints WHERE id = ?').run(complaintId);
    }
    for (const id of [citizenId, otherId, adminId].filter(Boolean)) db.prepare('DELETE FROM users WHERE id = ?').run(id);
    db.close();
  }
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exitCode = 1;
});
