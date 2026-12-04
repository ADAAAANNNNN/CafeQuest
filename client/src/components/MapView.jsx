import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { Coffee, MapPin, Navigation } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c; 
}

export default function MapView({ cafe }) {
  const [position, setPosition] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [distance, setDistance] = useState(null);

  useEffect(() => {
    const fetchLocation = async () => {
      if (cafe?.latitude && cafe?.longitude) {
        setPosition([Number(cafe.latitude), Number(cafe.longitude)]);
      } else if (cafe?.address) {
        try {
          const query = encodeURIComponent(`${cafe.address}, ${cafe.city || ''}, Philippines`);
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}`, {
            headers: { 'Accept': 'application/json', 'User-Agent': 'CafeQuest-App' }
          });
          const data = await res.json();
          if (data && data.length > 0) {
            setPosition([Number(data[0].lat), Number(data[0].lon)]);
          }
        } catch (error) {
          console.error("Geocoding failed:", error);
        }
      }
      setLoading(false);
    };

    if (cafe) fetchLocation();
  }, [cafe]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log("Location permission denied or error:", err),
        { enableHighAccuracy: true }
      );
    }
  }, []);

  useEffect(() => {
    if (position && userLocation) {
      const dist = getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, position[0], position[1]);
      setDistance(dist);
    }
  }, [position, userLocation]);

  if (loading) {
    return <div className="bg-coffee-50 p-6 rounded-2xl text-center text-coffee-500 text-sm">Locating café...</div>;
  }

  if (!position) {
    return (
      <div className="bg-coffee-50 p-6 rounded-2xl flex flex-col items-center justify-center text-coffee-500 text-sm text-center">
        <MapPin className="mb-2 text-coffee-300" size={24} />
        Location not found.
      </div>
    );
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${position[0]},${position[1]}`;

  const iconMarkup = renderToStaticMarkup(<Coffee size={20} color="white" />);
  const customIcon = divIcon({
    html: `<div style="background-color: #761d2a; padding: 8px; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">${iconMarkup}</div>`,
    className: 'custom-leaflet-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="h-64 w-full rounded-2xl overflow-hidden shadow-sm border border-coffee-100 z-0 relative">
        <MapContainer center={position} zoom={16} scrollWheelZoom={false} style={{ height: '100%', width: '100%', zIndex: 0 }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={position} icon={customIcon}>
            <Popup>
              <strong>{cafe.name}</strong><br />
              {cafe.address}
            </Popup>
          </Marker>
        </MapContainer>
      </div>

      {/* Distance & Directions Box - Now Stacked Vertically */}
      <div className="bg-white border border-coffee-100 rounded-xl p-4 flex flex-col gap-3 shadow-sm">
        <div>
          {distance !== null ? (
            <p className="text-sm font-bold text-coffee-900 text-center">
              {distance.toFixed(1)} km away from you
            </p>
          ) : (
            <p className="text-sm text-coffee-500 text-center">
              Enable location to see distance.
            </p>
          )}
        </div>
        
        <a 
          href={directionsUrl} 
          target="_blank" 
          rel="noreferrer"
          className="w-full inline-flex justify-center items-center gap-2 bg-coffee-900 hover:bg-black text-white px-4 py-2.5 rounded-lg text-sm font-bold transition shadow-md"
        >
          <Navigation size={16} /> Get Directions
        </a>
      </div>
    </div>
  );
}