import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage, imageUrl } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const statuses = ['Submitted', 'Pending', 'In Progress', 'Resolved', 'Rejected'];
const statInfo = [['total', 'Total reports', '↗'], ['Pending', 'Pending', '◷'], ['In Progress', 'In progress', '↻'], ['Resolved', 'Resolved', '✓'], ['Rejected', 'Rejected', '×']];

function AdminComplaint({ item, onSaved, onDeleted }) {
  const [status, setStatus] = useState(item.status);
  const [response, setResponse] = useState(item.admin_response || '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { await api.put(`/admin/complaints/${item.id}/status`, { status, admin_response: response }); setNotice('Report updated and visible to the citizen.'); onSaved(); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!window.confirm(`Delete report #${item.id}? This also removes its uploaded photo.`)) return;
    setBusy(true); setError('');
    try { await api.delete(`/complaints/${item.id}`); onDeleted(item.id); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  }
  return <article className="admin-complaint"><div className="admin-complaint-main"><div className="admin-card-top"><span className="complaint-id">#{String(item.id).padStart(4, '0')}</span><StatusBadge status={item.status} /><span className="admin-date">{new Date(`${item.created_at.replace(' ', 'T')}Z`).toLocaleDateString()}</span></div><h3>{item.title}</h3><p className="admin-description">{item.description}</p><div className="admin-meta"><span>{item.category}</span><span>{item.address}</span><a href={`https://www.openstreetmap.org/?mlat=${item.latitude}&mlon=${item.longitude}#map=17/${item.latitude}/${item.longitude}`} target="_blank" rel="noreferrer">Open location ↗</a></div><div className="reporter-line"><b>Reported by {item.reporter_name}</b><span>{item.reporter_email}</span><span>{item.reporter_phone}</span></div>{item.image && <a className="admin-photo-link" href={imageUrl(item.image)} target="_blank" rel="noreferrer"><img src={imageUrl(item.image)} alt={`Report ${item.id}`} /><span>View uploaded photo ↗</span></a>}</div>
    <form className="admin-edit" onSubmit={save}><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></label><label>Administrative response<textarea value={response} onChange={(event) => setResponse(event.target.value)} maxLength="1000" rows="3" placeholder="Share a useful update with the citizen…" /><small>{response.length}/1,000 characters</small></label>{notice && <div className="alert alert-success compact-alert">{notice}</div>}{error && <div className="alert alert-error compact-alert">{error}</div>}<div className="admin-edit-actions"><button className="button button-primary button-small" disabled={busy}>{busy ? 'Saving…' : 'Save update'}</button><button type="button" className="button button-danger button-small" onClick={remove} disabled={busy}>Delete report</button></div></form></article>;
}

export default function AdminPage() {
  const [dashboard, setDashboard] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [showUsers, setShowUsers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const reload = useCallback(() => setRefresh((value) => value + 1), []);

  useEffect(() => {
    setLoading(true); setError('');
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    Promise.all([api.get('/admin/dashboard'), api.get(`/admin/complaints?${params}`)])
      .then(([dashboardResponse, complaintsResponse]) => { setDashboard(dashboardResponse.data); setComplaints(complaintsResponse.data.complaints); })
      .catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [status, search, refresh]);

  useEffect(() => {
    if (!showUsers) return;
    api.get('/admin/users').then(({ data }) => setUsers(data.users)).catch((e) => setError(getErrorMessage(e)));
  }, [showUsers, refresh]);

  function applySearch(event) { event.preventDefault(); setSearch(searchInput.trim()); }
  function onDeleted(id) { setComplaints((items) => items.filter((item) => item.id !== id)); reload(); }

  return <section className="page-shell admin-page"><div className="dashboard-welcome"><div><span className="eyebrow">MUNICIPAL SERVICE DESK</span><h1>Community reports.</h1><p>Review incoming issues, share a response, and keep neighbors up to date.</p></div><button className="button button-outline" onClick={() => setShowUsers((value) => !value)}>{showUsers ? 'Hide citizen list' : 'View registered citizens'}</button></div>
    <div className="stats-grid admin-stats">{statInfo.map(([key, label, icon]) => <article className="stat-card" key={key}><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><strong>{loading ? '—' : (key === 'total' ? dashboard?.total : dashboard?.counts?.[key]) ?? 0}</strong><small>{key === 'total' ? `${dashboard?.users ?? 0} registered citizens` : 'Reports with this status'}</small></article>)}</div>
    {error && <div className="alert alert-error">{error}</div>}
    {showUsers && <div className="content-panel citizen-panel"><div className="panel-heading"><div><span className="form-kicker">COMMUNITY MEMBERS</span><h2>Registered citizens</h2></div><span className="map-count">{users.length} citizens</span></div>{users.length === 0 ? <div className="loading-block"><span className="spinner" /> Loading citizen list…</div> : <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Reports</th><th>Joined</th></tr></thead><tbody>{users.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.email}</td><td>{item.phone}</td><td>{item.complaint_count}</td><td>{new Date(`${item.created_at.replace(' ', 'T')}Z`).toLocaleDateString()}</td></tr>)}</tbody></table></div>}</div>}
    <div className="content-panel admin-inbox"><div className="panel-heading"><div><span className="form-kicker">INCOMING WORK</span><h2>All reports</h2></div><span className="map-count">{loading ? 'Loading…' : `${complaints.length} shown`}</span></div><div className="admin-tools"><form className="search-form" onSubmit={applySearch}><span>⌕</span><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search ID, title, area, or citizen" aria-label="Search reports" /><button className="button button-primary button-small">Search</button></form><label className="filter-control"><span className="sr-only">Filter status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label></div>
      {loading ? <div className="loading-block"><span className="spinner" /> Loading reports…</div> : complaints.length === 0 ? <div className="empty-state"><span>✓</span><h3>No reports match those filters.</h3><p>Try another search or show all statuses.</p></div> : <div className="admin-complaint-list">{complaints.map((item) => <AdminComplaint item={item} key={item.id} onSaved={reload} onDeleted={onDeleted} />)}</div>}
    </div>
  </section>;
}
