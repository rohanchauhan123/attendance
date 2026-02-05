import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet-defaulticon-compatibility";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";

interface MapPickerProps {
  onLocationSelect: (lat: number, lng: number) => void;
  initialLat?: number;
  initialLng?: number;
  radius?: number;
}

function LocationMarker({ onSelect, radius }: { onSelect: (lat: number, lng: number) => void; radius?: number }) {
  const [position, setPosition] = useState<L.LatLng | null>(null);
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);

  return position === null ? null : (
    <>
      <Marker position={position}></Marker>
      {radius && <Circle center={position} radius={radius} pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.2 }} />}
    </>
  );
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

export function MapPicker({ onLocationSelect, initialLat, initialLng, radius }: MapPickerProps) {
  const [center, setCenter] = useState<[number, number]>([40.7128, -74.0060]);

  useEffect(() => {
    if (initialLat && initialLng) {
      setCenter([initialLat, initialLng]);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCenter([pos.coords.latitude, pos.coords.longitude]),
        () => console.log("Location access denied")
      );
    }
  }, [initialLat, initialLng]);

  return (
    <div className="h-[300px] w-full rounded-xl overflow-hidden border shadow-inner">
      <MapContainer 
        center={center} 
        zoom={13} 
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater center={center} />
        <LocationMarker onSelect={onLocationSelect} radius={radius} />
      </MapContainer>
    </div>
  );
}
