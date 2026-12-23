import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import api, { getErrorMessage, imageUrl } from '../services/api';

const stages = ['Submitted', 'Pending', 'In Progress', 'Resolved'];
const dateLabel = (value) => new Date(`${value.replace(' ', 'T')}Z`).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function ComplaintDetail({ complaint }) {
  const current = complaint.status === 'Rejected' ? -1 : stages.indexOf(complaint.status);
  return <div className="detail-panel"><div className="detail-columns"><div><span className="form-kicker">REPORT DETAILS</span><h3>{complaint.title}</h3><p>{complaint.description}</p><div className="detail-meta"><span>Category <b>{complaint.category}</b></span><span>Location <b>{complaint.address}</b></span><span>Coordinates <b>{Number(complaint.latitude).toFixed(5)}, {Number(complaint.longitude).toFixed(5)}</b></span><span>Submitted <b>{dateLabel(complaint.created_at)}</b></span></div><a className="text-link" href={`https://www.openstreetmap.org/?mlat=${complaint.latitude}&mlon=${complaint.longitude}#map=17/${complaint.latitude}/${complaint.longitude}`} target="_blank" rel="noreferrer">Open location in OpenStreetMap ↗</a></div>{complaint.image && <a className="detail-photo" href={imageUrl(complaint.image)} target="_blank" rel="noreferrer"><img src={imageUrl(complaint.image)} alt={`Photo for report ${complaint.id}`} /><small>Open photo ↗</small></a>}</div>
    <div className="timeline"><span className="form-kicker">PROGRESS</span>{complaint.status === 'Rejected' ? <div className="rejected-note"><StatusBadge status="Rejected" /><p>{complaint.admin_response || 'The team could not proceed with this report.'}</p></div> : <div className="timeline-steps">{stages.map((stage, index) => <div className={`timeline-step ${current >= index ? 'complete' : ''} ${current === index ? 'active' : ''}`} key={stage}><span>{current >= index ? '✓' : index + 1}</span><b>{stage}</b>{index === current && <small>Current status</small>}</div>)}</div>}{complaint.admin_response && complaint.status !== 'Rejected' && <div className="admin-response"><b>Team update</b><p>{complaint.admin_response}</p></div>}</div>
  </div>;
}

export default function TrackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const initial = searchParams.get('search') || '';
  const submittedReportId = Number(location.state?.reportId || initial);
  const [query, setQuery] = useState(initial);
  const [status, setStatus] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(initial ? Number(initial) : null);
  const [success, setSuccess] = useState(Boolean(location.state?.submitted));

  useEffect(() => {
    const params = new URLSearchParams();
    if (initial) params.set('search', initial);
    if (status) params.set('status', status);
    setLoading(true); setError('');
    api.get(`/complaints?${params.toString()}`).then(({ data }) => setComplaints(data.complaints))
      .catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [initial, status]);
  function search(event) { event.preventDefault(); const searchValue = query.trim().replace(/^#/, ''); setSearchParams(searchValue ? { search: searchValue } : {}); setExpanded(Number(searchValue) || null); }
  return <section className="page-shell"><div className="page-intro"><span className="eyebrow">YOUR REPORTS, ALL IN ONE PLACE</span><h1>Track a report.</h1><p>See the latest status, check the photo and location, and read any update from the municipal team.</p></div>
    {success && <div className="alert alert-success">Your report was submitted. Your report ID is <strong>#{String(submittedReportId).padStart(4, '0')}</strong>. Use this ID in the search box to check whether the report is resolved.</div>}
    <div className="content-panel"><div className="track-tools"><form className="search-form" onSubmit={search}><label className="sr-only" htmlFor="complaint-search">Search by complaint ID, title or area</label><span>⌕</span><input id="complaint-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by report ID, title, or area" /><button className="button button-primary button-small">Search</button></form><label className="filter-control"><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Every status</option>{['Submitted', 'Pending', 'In Progress', 'Resolved', 'Rejected'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? <div className="loading-block"><span className="spinner" /> Loading your reports…</div> : complaints.length === 0 ? <div className="empty-state"><span>⌕</span><h3>No reports found.</h3><p>Try another report ID or clear the status filter.</p><Link className="button button-outline" to="/report">Submit a report</Link></div> : <div className="track-list">{complaints.map((item) => <article className={`track-card ${expanded === item.id ? 'is-expanded' : ''}`} key={item.id}><button className="track-card-head" onClick={() => setExpanded(expanded === item.id ? null : item.id)} aria-expanded={expanded === item.id}><span className="complaint-id">#{String(item.id).padStart(4, '0')}</span><span className="complaint-main"><strong>{item.title}</strong><small>{item.address} · Updated {dateLabel(item.updated_at)}</small></span><StatusBadge status={item.status} /><span className="row-arrow">{expanded === item.id ? '⌃' : '⌄'}</span></button>{expanded === item.id && <ComplaintDetail complaint={item} />}</article>)}</div>}
    </div>
  </section>;
}
