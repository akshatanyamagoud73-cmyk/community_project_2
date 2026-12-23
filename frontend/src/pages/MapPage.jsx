import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import StatusBadge from '../components/StatusBadge';
import api, { getErrorMessage, imageUrl } from '../services/api';

const markerIcon = L.divIcon({ className: 'leaflet-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
const fallbackCenter = [12.9716, 77.5946];

function MapBounds({ complaints }) {
  const map = useMap();
  useEffect(() => {
    if (complaints.length === 1) map.setView([complaints[0].latitude, complaints[0].longitude], 15);
    else if (complaints.length > 1) map.fitBounds(complaints.map((item) => [item.latitude, item.longitude]), { padding: [36, 36], maxZoom: 14 });
  }, [complaints, map]);
  return null;
}

export default function MapPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => { api.get('/complaints/map').then(({ data }) => setComplaints(data.complaints)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)); }, []);
  const visible = useMemo(() => status ? complaints.filter((item) => item.status === status) : complaints, [complaints, status]);
  return <section className="map-page"><div className="map-heading"><div><span className="eyebrow">A COMMUNITY VIEW</span><h1>Waste reports near you.</h1><p>Explore reports that neighbors have shared and follow the progress in each area.</p></div><div className="map-heading-side"><label>Show <select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{['Submitted', 'Pending', 'In Progress', 'Resolved', 'Rejected'].map((item) => <option key={item}>{item}</option>)}</select></label><span className="map-count">{loading ? 'Loading…' : `${visible.length} ${visible.length === 1 ? 'report' : 'reports'}`}</span></div></div>
    {error && <div className="alert alert-error">{error}</div>}
    <div className="community-map-wrap"><MapContainer center={fallbackCenter} zoom={12} scrollWheelZoom className="community-map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><MapBounds complaints={visible} />{visible.map((item) => <Marker key={item.id} position={[item.latitude, item.longitude]} icon={markerIcon}><Popup><div className="map-popup"><div className="map-popup-top"><b>Report #{String(item.id).padStart(4, '0')}</b><StatusBadge status={item.status} /></div><h3>{item.title}</h3><p>{item.description}</p>{item.image && <img src={imageUrl(item.image)} alt={`Report ${item.id}`} />}<small>{item.address}</small></div></Popup></Marker>)}</MapContainer>
      {!loading && visible.length === 0 && <div className="map-empty"><span>⌖</span><b>No reports to show here yet.</b><small>Be the first to share an issue from your neighborhood.</small></div>}</div>
    <p className="map-credit">Map tiles © OpenStreetMap contributors. Report locations and details are shared with the community.</p>
  </section>;
}
