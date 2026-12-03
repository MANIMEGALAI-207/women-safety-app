import { useState, useEffect } from 'react';
import axios from 'axios';

export default function PoliceDashboard() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  // Font Add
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
    const interval = setInterval(fetchAlerts, 5000);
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

  const copyLocation = (lat, lng, id) => {
    const locationText = `${lat}, ${lng}`;
    navigator.clipboard.writeText(locationText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000); // 2 seconds la clear aagum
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

                  {/* Location Coordinates */}
                  <div className="bg-gray-100 p-3 rounded-lg mb-4 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-gray-500 font-bold">📍 LOCATION</p>
                      <p className="text-sm text-gray-800 font-mono">
                        {alert.lat.toFixed(5)}, {alert.lng.toFixed(5)}
                      </p>
                    </div>
                    <button
                      onClick={() => copyLocation(alert.lat, alert.lng, alert.id)}
                      className={`px-4 py-2 rounded-lg font-bold text-sm transition ${
                        copiedId === alert.id 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {copiedId === alert.id ? '✓ Copied!' : '📋 Copy'}
                    </button>
                  </div>

                  {/* Audio Player */}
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