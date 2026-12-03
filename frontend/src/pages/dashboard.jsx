import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom'; // History-ku poga

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const audioRef = useRef(null);
  const navigate = useNavigate();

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

    // ✅ SOS actual function (Fast Alert)
  const handleSOS = useCallback(async () => {
    setLoading(true);

    let latitude = 0.0;
    let longitude = 0.0;

    try {
      // 💡 5 seconds mattum wait pandrom (Fast alert ku)
      const position = await new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => reject(new Error("Location timeout")), 5000);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(timeoutId);
            resolve(pos);
          },
          (err) => {
            clearTimeout(timeoutId);
            reject(err);
          },
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
      });

      latitude = position.coords.latitude;
      longitude = position.coords.longitude;
    } catch (locationError) {
      console.log("Location not found in 5s, sending SOS without exact location.");
      // Location kidaikala na, 0.0 anuppuvom (illa pazhaya location)
    }

    // 💡 Location kidaithalum, illanalum udane alert anuppuvom
    try {
      const username = localStorage.getItem('username');
      let emergencyContact = '';

      if (!username) {
        emergencyContact = prompt("⚠️ SOS Alert! Please enter your emergency contact number (with country code, e.g., 919876543210):");
        
        if (!emergencyContact) {
          alert("SOS Cancelled. Emergency number is required to send alert.");
          setLoading(false);
          setSuccess(false);
          return; 
        }
      }

      // Backend-ku anuppu (5 seconds la mudinjidum)
      const res = await axios.post(
        'https://women-safety-backend-1-34sx.onrender.com/api/sos/create/',
        { 
          lat: latitude, 
          lng: longitude, 
          username: username || 'Guest',
          emergency_contact: emergencyContact 
        }
      );

      setSuccess(true); // ✅ Alert Sent

      // 🎤 Audio record (Background la)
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
          <p className="text-gray-600 mb-4">Audio & Location saved to history.</p>
          <button 
            onClick={() => navigate('/police')} 
            className="bg-purple-600 text-white px-6 py-2 rounded-lg font-bold"
          >
            View My Alerts
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <button
            onClick={handleSOS}
            disabled={loading}
            className="w-64 h-64 rounded-full bg-red-600 text-white text-4xl font-bold shadow-2xl hover:bg-red-700 transition disabled:opacity-50 animate-pulse"
          >
            {loading ? 'Sending...' : 'SOS'}
          </button>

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