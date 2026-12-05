import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [sosId, setSosId] = useState(null); // 💡 SOS ID store panna
  const audioRef = useRef(null);

  // Font Add
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    audioRef.current = new Audio('/universfield-ringtone-091-496417.mp3');
    audioRef.current.loop = true;
  }, []);

  // ✅ SOS actual function (0 Seconds Alert)
  const handleSOS = useCallback(async () => {
    if (loading || success) return;
    setLoading(true);

    const username = localStorage.getItem('username');
    let emergencyContact = localStorage.getItem('emergency_contact') || '';

    // 1. UDANE Alert anuppu (Default location vachu - Alert fast ah poga)
    let lat = 11.0168; // Default Coimbatore
    let lng = 76.9558;

    try {
      const res = await axios.post(
        'https://women-safety-backend-1-34sx.onrender.com/api/sos/create/',
        { 
          lat: lat, 
          lng: lng, 
          username: username || 'Guest',
          emergency_contact: emergencyContact 
        }
      );

      setSuccess(true);
      setLoading(false);
      setSosId(res.data.id); // 💡 SOS ID save pandrom

      // 2. Background la Current Location edukka try pandrom
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            console.log("Actual Location Found:", latitude, longitude);
            
            // Current Location backend la update pannu
            try {
              await axios.patch(`https://women-safety-backend-1-34sx.onrender.com/api/sos/${res.data.id}/update-location/`, {
                lat: latitude,
                lng: longitude
              });
              console.log("Location updated in backend");
            } catch (err) {
              console.log("Backend update failed:", err);
            }
          },
          (error) => console.log("Location error:", error),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }

      // 3. 🎤 Audio record (Background la)
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        const audioChunks = [];

        mediaRecorder.ondataavailable = (e) => audioChunks.push(e.data);

        mediaRecorder.onstop = async () => {
          try {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            const formData = new FormData();
            formData.append('audio', audioBlob, 'sos_audio.webm');

            await axios.post(
              `https://women-safety-backend-1-34sx.onrender.com/api/sos/${res.data.id}/upload-audio/`,
              formData,
              { headers: { 'Content-Type': 'multipart/form-data' } }
            );
          } catch (err) {
            console.error('Audio upload failed:', err);
          } finally {
            stream.getTracks().forEach((track) => track.stop());
          }
        };

        mediaRecorder.start();
        setTimeout(() => mediaRecorder.stop(), 5000);
      } catch (audioErr) {
        console.error('Audio record failed:', audioErr);
      }

    } catch (error) {
      console.error('SOS failed:', error);
      alert('⚠️ SOS failed! Please check internet.');
      setLoading(false);
    }
  }, [loading, success]);

  // ✅ I am Safe (Cancel Alert) Function
  const handleIAmSafe = async () => {
    if (!sosId) return;
    
    try {
      // Backend la alert ah "Resolved" nu maathu
      await axios.patch(`https://women-safety-backend-1-34sx.onrender.com/api/sos/${sosId}/resolve/`);
      
      // UI ah reset pannu
      alert("✅ Alert Cancelled. You are marked safe!");
      setSuccess(false);
      setSosId(null);
    } catch (error) {
      console.error('Error resolving alert:', error);
      alert("⚠️ Could not cancel alert. Please try again.");
    }
  };

  const handleFakeCall = () => {
    setShowFakeCall(true);
    if (audioRef.current) {
      audioRef.current.play().catch((err) => console.error(err));
    }
  };

  const handleDecline = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setShowFakeCall(false);
  };

  const handleAccept = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setShowFakeCall(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex flex-col items-center justify-center p-6 relative font-['Poppins']">
      <h1 className="text-4xl font-bold text-purple-800 mb-2 drop-shadow-md">🚨 Women Safety</h1>
      <p className="text-gray-700 mb-8 whitespace-nowrap text-sm sm:text-base font-medium">
        Press the SOS button in case of emergency
      </p>

      {success ? (
        <div className="bg-white p-8 rounded-3xl shadow-2xl text-center max-w-md border-4 border-green-400">
          <p className="text-3xl text-green-600 font-bold mb-2">✅ SOS Sent!</p>
          <p className="text-gray-600 mb-6">Your location is shared.</p>
          <button
            onClick={handleIAmSafe}
            className="w-full bg-green-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-600 transition shadow-lg transform hover:scale-105"
          >
            🙋‍♀️ I am Safe (Cancel Alert)
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <button
            onClick={handleSOS}
            disabled={loading}
            className="w-64 h-64 rounded-full bg-gradient-to-br from-red-500 to-red-700 text-white text-5xl font-extrabold shadow-[0_0_40px_rgba(255,0,0,0.6)] hover:shadow-[0_0_60px_rgba(255,0,0,0.8)] transition-all duration-300 disabled:opacity-50 animate-pulse border-4 border-red-300"
          >
            {loading ? 'Sending...' : 'SOS'}
          </button>

          <button
            onClick={handleFakeCall}
            className="mt-10 bg-gradient-to-r from-purple-600 to-purple-800 text-white px-12 py-4 rounded-2xl font-bold text-lg hover:from-purple-700 hover:to-purple-900 transition shadow-lg transform hover:scale-105"
          >
            📞 Fake Call
          </button>
        </div>
      )}

      {showFakeCall && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-3xl text-center w-80 shadow-2xl border-4 border-gray-200">
            <p className="text-lg text-gray-500 mb-2 animate-bounce">📞 Incoming Call</p>
            <p className="text-5xl font-bold text-gray-800 mb-2">Dad</p>
            <p className="text-gray-500 mb-8 font-mono">+91 8973997743</p>
            <div className="flex gap-6 justify-center">
              <button
                onClick={handleDecline}
                className="bg-red-500 text-white px-8 py-4 rounded-full font-bold hover:bg-red-600 transition shadow-lg text-xl"
              >
                ❌
              </button>
              <button
                onClick={handleAccept}
                className="bg-green-500 text-white px-8 py-4 rounded-full font-bold hover:bg-green-600 transition shadow-lg text-xl"
              >
                📞
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}