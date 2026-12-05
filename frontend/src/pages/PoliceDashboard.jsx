import { useState, useEffect } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function PoliceDashboard() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await axios.get('https://women-safety-backend-1-34sx.onrender.com/api/sos/list/');
      setAlerts(res.data);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000); // Every 5 seconds update
    return () => clearInterval(interval);
  }, []);

  const handleResolve = async (id) => {
    setAlerts(alerts.filter(a => a.id !== id));
    try {
      await axios.patch(`https://women-safety-backend-1-34sx.onrender.com/api/sos/${id}/resolve/`);
    } catch (error) {
      console.error('Resolve error:', error);
      fetchAlerts();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-['Poppins']">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-purple-700 mb-6 flex items-center gap-2">
          📋 Alert History
        </h1>
        
        {loading ? (
          <div className="text-center text-gray-500">Loading alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="bg-white p-8 rounded-xl shadow text-center">
            <p className="text-gray-500 text-lg">✅ No pending SOS alerts right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {alerts.map((alert) => (
              <div key={alert.id} className="bg-white rounded-xl shadow-md overflow-hidden border-l-4 border-red-500">
                <div className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="text-xl font-bold text-gray-800">🚨 {alert.user_name || 'Guest User'}</h2>
                    <span className="bg-red-100 text-red-600 text-xs px-2 py-1 rounded-full font-bold">PENDING</span>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-4">
                    ⏰ {new Date(alert.created_at).toLocaleString()}
                  </p>

                  {/* 💡 Live Map */}
                  <div className="h-48 w-full rounded-lg overflow-hidden mb-4 relative z-0">
                    <MapContainer 
                      center={[alert.lat, alert.lng]} 
                      zoom={15} 
                      style={{ height: '100%', width: '100%' }}
                      zoomControl={false}
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Marker position={[alert.lat, alert.lng]}>
                        <Popup>User is here</Popup>
                      </Marker>
                    </MapContainer>
                  </div>

                  {/* Call Now Button */}
                  <div className="bg-gray-100 p-3 rounded-lg mb-4">
                    <p className="text-xs text-gray-500 font-bold mb-1">📞 Emergency Contact</p>
                    {alert.emergency_contact ? (
                      <a 
                        href={`tel:${alert.emergency_contact}`} 
                        className="block w-full bg-green-600 text-white text-center py-2 rounded-lg hover:bg-green-700 font-bold transition shadow"
                      >
                        📞 Call {alert.emergency_contact}
                      </a>
                    ) : (
                      <p className="text-sm text-red-500 font-bold">No number provided</p>
                    )}
                  </div>

                  {/* Audio */}
                  {alert.audio_url && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-1">🎤 Voice Evidence:</p>
                      <audio controls className="w-full h-10">
                        <source src={alert.audio_url} type="audio/webm" />
                      </audio>
                    </div>
                  )}

                  <button
                    onClick={() => handleResolve(alert.id)}
                    className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-bold transition"
                  >
                    ✓ Mark as Resolved
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}