import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

const pin = L.divIcon({ className: 'leaflet-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] });

function ClickToPlace({ onChoose }) {
  useMapEvents({ click(event) { onChoose(event.latlng.lat, event.latlng.lng); } });
  return null;
}

function CenterOnPoint({ latitude, longitude }) {
  const map = useMap();
  useEffect(() => {
    if (latitude !== '' && longitude !== '' && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))) {
      map.setView([Number(latitude), Number(longitude)], Math.max(map.getZoom(), 15));
    }
  }, [latitude, longitude, map]);
  return null;
}

export default function MapPicker({ latitude, longitude, onChoose }) {
  const valid = latitude !== '' && longitude !== '' && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
  const center = useMemo(() => valid ? [Number(latitude), Number(longitude)] : [12.9716, 77.5946], [latitude, longitude, valid]);
  return <MapContainer center={center} zoom={valid ? 15 : 11} scrollWheelZoom className="picker-map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <ClickToPlace onChoose={onChoose} />
    <CenterOnPoint latitude={latitude} longitude={longitude} />
    {valid && <Marker position={[Number(latitude), Number(longitude)]} icon={pin} />}
  </MapContainer>;
}
