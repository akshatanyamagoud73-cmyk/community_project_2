import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const statDefinitions = [['all', 'All reports', '↗'], ['Pending', 'Pending', '◷'], ['In Progress', 'In progress', '↻'], ['Resolved', 'Resolved', '✓']];
const dateLabel = (value) => new Date(`${value.replace(' ', 'T')}Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export default function DashboardPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/complaints').then(({ data }) => setComplaints(data.complaints)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)); }, []);
  const count = (status) => status === 'all' ? complaints.length : complaints.filter((item) => status === 'Pending' ? ['Submitted', 'Pending'].includes(item.status) : item.status === status).length;
  return <section className="page-shell"><div className="dashboard-welcome"><div><span className="eyebrow">YOUR COMMUNITY AT A GLANCE</span><h1>Good morning, {user.name.split(' ')[0]}.</h1><p>Every report is a step toward a cleaner neighborhood.</p></div><Link className="button button-primary" to="/report">＋ New report</Link></div>
    <div className="stats-grid">{statDefinitions.map(([key, label, icon]) => <article className="stat-card" key={key}><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><strong>{loading ? '—' : count(key)}</strong><small>{key === 'all' ? 'Reports you have sent' : 'Reports with this status'}</small></article>)}</div>
    <div className="content-panel"><div className="panel-heading"><div><span className="form-kicker">YOUR ACTIVITY</span><h2>Recent reports</h2></div><Link className="text-link" to="/track">See all reports <span>→</span></Link></div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? <div className="loading-block"><span className="spinner" /> Loading your reports…</div> : complaints.length === 0 ? <div className="empty-state"><span>⌖</span><h3>Your first report can make a difference.</h3><p>When you see uncollected waste, share a photo and location to get things moving.</p><Link className="button button-primary" to="/report">Create your first report</Link></div> : <div className="complaint-list">{complaints.slice(0, 5).map((item) => <Link className="complaint-row" to={`/track?search=${item.id}`} key={item.id}><span className="complaint-id">#{String(item.id).padStart(4, '0')}</span><span className="complaint-main"><strong>{item.title}</strong><small>{item.address} · {dateLabel(item.created_at)}</small></span><StatusBadge status={item.status} /><span className="row-arrow">→</span></Link>)}</div>}
    </div>
  </section>;
}
