import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const audioRef = useRef(null);

  // 💡 Font Add Panna Code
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

  // ✅ SOS actual function (API call + audio)
  const handleSOS = useCallback(async () => {
    setLoading(true);

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      });

      const { latitude, longitude } = position.coords;
      let username = localStorage.getItem('username');
      let emergencyContact = '';

      // 💡 REGISTER PANNALA NA NUMBER KEKKANUM
      if (!username) {
        emergencyContact = prompt("⚠️ SOS Alert! Please enter your emergency contact number (with country code, e.g., 919876543210):");
        
        // Number kudukkala na, SOS anuppakoodathu
        if (!emergencyContact) {
          alert("SOS Cancelled. Emergency number is required to send alert.");
          setLoading(false);
          setSuccess(false);
          return; 
        }
      }

      // Backend-ku data anuppu
      const res = await axios.post(
        'https://women-safety-backend-1-34sx.onrender.com/api/sos/create/',
        { 
          lat: latitude, 
          lng: longitude, 
          username: username || 'Guest', // Register pannala na 'Guest' nu poidum
          emergency_contact: emergencyContact // Number ah anuppu
        }
      );

      setSuccess(true);

      // 🎤 Audio record (5 seconds)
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
      alert('⚠️ SOS failed! Please check location permissions or call 112 directly.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Countdown start
  const startSOSCountdown = () => {
    if (loading) return;
    setCountdown(5);
  };

  // ✅ Countdown timer
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      handleSOS();
      setCountdown(null);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, handleSOS]);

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
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-100 flex flex-col items-center justify-center p-6 relative font-['Poppins']">
      <h1 className="text-4xl font-bold text-purple-700 mb-2">🚨 Women Safety</h1>
      <p className="text-gray-600 mb-8 whitespace-nowrap text-sm sm:text-base">
        Press the SOS button in case of emergency
      </p>

      {success ? (
        <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md">
          <p className="text-2xl text-green-600 font-bold mb-4">✅ SOS Alert Sent!</p>
          <p className="text-gray-600">Police will arrive soon.</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          {countdown !== null ? (
            <div className="flex flex-col items-center">
              <div className="w-64 h-64 rounded-full bg-red-600 text-white flex flex-col items-center justify-center shadow-2xl">
                <span className="text-7xl font-bold">{countdown}</span>
                <span className="text-sm mt-2">Sending SOS...</span>
              </div>
              <button
                onClick={() => setCountdown(null)}
                className="mt-6 bg-gray-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-gray-700 transition"
              >
                ❌ Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={startSOSCountdown}
              disabled={loading}
              className="w-64 h-64 rounded-full bg-red-600 text-white text-4xl font-bold shadow-2xl hover:bg-red-700 transition disabled:opacity-50 animate-pulse"
            >
              {loading ? 'Sending...' : 'SOS'}
            </button>
          )}

          <button
            onClick={handleFakeCall}
            className="mt-8 bg-purple-600 text-white px-10 py-3 rounded-xl font-bold text-lg hover:bg-purple-700 transition"
          >
            📞 Fake Call
          </button>
        </div>
      )}

      {showFakeCall && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-3xl text-center w-80 shadow-2xl">
            <p className="text-lg text-gray-500 mb-2">📞 Incoming Call</p>
            <p className="text-4xl font-bold text-gray-800 mb-2">Dad</p>
            <p className="text-gray-500 mb-8">+91 8973997743</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleDecline}
                className="bg-red-500 text-white px-8 py-3 rounded-full font-bold hover:bg-red-600 transition"
              >
                Decline
              </button>
              <button
                onClick={handleAccept}
                className="bg-green-500 text-white px-8 py-3 rounded-full font-bold hover:bg-green-600 transition"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}