import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null); // Background location
  const audioRef = useRef(null);

  // Font Add
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }, []);

  // 💡 App open aana odane background la location start pandrom (0 seconds ku help)
  useEffect(() => {
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          console.log("Location updated in background");
        },
        (error) => console.log("Background location error:", error),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

    // ✅ SOS actual function (2 Seconds Location Timeout)
  const handleSOS = useCallback(async () => {
    setLoading(true);

    const username = localStorage.getItem('username');
    let emergencyContact = '';

    if (!username) {
      emergencyContact = prompt("⚠️ SOS Alert! Please enter your emergency contact number (with country code, e.g., 919876543210):");
      if (!emergencyContact) {
        alert("SOS Cancelled. Emergency number is required.");
        setLoading(false);
        setSuccess(false);
        return; 
      }
    }

    // 💡 GPS Location edukka 2 seconds mattum wait pandrom
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            // 1. Location kedaicha odane backend-ku anuppu (Current Location)
            const res = await axios.post(
              'https://women-safety-backend-1-34sx.onrender.com/api/sos/create/',
              { 
                lat: latitude, 
                lng: longitude, 
                username: username || 'Guest',
                emergency_contact: emergencyContact 
              }
            );

            setSuccess(true);
            setLoading(false);

            // 2. 🎤 Audio record (Background la)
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
        },
        (error) => {
          // Location edukka mudiyala na (GPS off ah irundha)
          console.error('Location error:', error);
          alert('⚠️ Please turn on your GPS/Location and try again!');
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 2000, maximumAge: 0 } // 2 seconds timeout
      );
    } else {
      alert('Geolocation is not supported by this browser.');
      setLoading(false);
    }
  }, []);

  // I am Safe (Cancel Alert) - (Pazhaya mathiri)
  const handleIAmSafe = async () => {
    if (!success) return;
    // Backend la alert ah resolve pannalam (Venum na)
    alert("✅ You are marked safe!");
    setSuccess(false);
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
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-100 flex flex-col items-center justify-center p-6 relative font-['Poppins']">
      <h1 className="text-4xl font-bold text-purple-700 mb-2">🚨 Women Safety</h1>
      <p className="text-gray-600 mb-8 whitespace-nowrap text-sm sm:text-base">
        Press the SOS button in case of emergency
      </p>

      {success ? (
        <div className="bg-white p-8 rounded-2xl shadow-xl text-center max-w-md">
          <p className="text-2xl text-green-600 font-bold mb-2">✅ SOS Alert Sent!</p>
          <p className="text-gray-500 text-sm mb-6">Your location is shared.</p>
          <button
            onClick={handleIAmSafe}
            className="w-full bg-green-500 text-white py-3 rounded-xl font-bold text-lg hover:bg-green-600 transition shadow-lg"
          >
            🙋‍♀️ I am Safe (Cancel Alert)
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