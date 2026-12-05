
import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = 'https://women-safety-backend-1-34sx.onrender.com/api';

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [whatsappSent, setWhatsappSent] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [sosId, setSosId] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);

  const audioRef = useRef(null);

  // Add Google Font
  useEffect(() => {
    const link = document.createElement('link');
    link.href =
      'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  // Fake call ringtone
  useEffect(() => {
    audioRef.current = new Audio('/universfield-ringtone-091-496417.mp3');
    audioRef.current.loop = true;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Live location tracking
  useEffect(() => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setCurrentLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });

        console.log('Live location updated:', {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        console.error('Location error:', error.message);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // SOS Function
  const handleSOS = useCallback(async () => {
    if (loading || success) return;

    setLoading(true);

    const username = localStorage.getItem('username');
    const emergencyContact =
      localStorage.getItem('emergency_contact') || '';

    // Validate emergency contact
    if (!emergencyContact.trim()) {
      alert(
        '⚠️ Emergency contact not found!\nPlease login again or update your emergency contact.'
      );
      setLoading(false);
      return;
    }

    // Get location
    const lat = currentLocation?.lat ?? 11.0168;
    const lng = currentLocation?.lng ?? 76.9558;

    try {
      const res = await axios.post(`${API_URL}/sos/create/`, {
        lat,
        lng,
        username: username || 'Guest',
        emergency_contact: emergencyContact,
      });

      console.log('SOS API Response:', res.data);

      // Save SOS ID
      setSosId(res.data.id);

      // Check WhatsApp status
      if (res.data.whatsapp_sent === true) {
        setWhatsappSent(true);
        setSuccess(true);

        alert('✅ SOS alert sent successfully to your emergency contact!');
      } else {
        setWhatsappSent(false);
        setSuccess(true);

        alert(
          '⚠️ SOS request saved, but WhatsApp message was not sent.\n\nReason: ' +
            JSON.stringify(res.data.whatsapp_response)
        );
      }

      // Audio recording
      try {
        if (
          !navigator.mediaDevices ||
          !navigator.mediaDevices.getUserMedia
        ) {
          throw new Error('Audio recording is not supported');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

        const mediaRecorder = new MediaRecorder(stream);
        const audioChunks = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunks.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          try {
            const audioBlob = new Blob(audioChunks, {
              type: 'audio/webm',
            });

            const formData = new FormData();
            formData.append('audio', audioBlob, 'sos_audio.webm');

            await axios.post(
              `${API_URL}/sos/${res.data.id}/upload-audio/`,
              formData
            );

            console.log('Audio uploaded successfully');
          } catch (audioError) {
            console.error('Audio upload failed:', audioError);
          } finally {
            stream.getTracks().forEach((track) => track.stop());
          }
        };

        mediaRecorder.start();

        setTimeout(() => {
          if (mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
          }
        }, 5000);
      } catch (audioError) {
        console.error('Audio recording failed:', audioError);
      }
    } catch (error) {
      console.error('SOS failed:', error);

      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message;

      alert('⚠️ SOS failed!\n' + errorMessage);

      setLoading(false);
      return;
    }

    setLoading(false);
  }, [loading, success, currentLocation]);

  // I am Safe - Resolve SOS
  const handleIAmSafe = async () => {
    if (!sosId) return;

    try {
      await axios.patch(`${API_URL}/sos/${sosId}/resolve/`);

      alert('✅ Alert cancelled. You are marked safe!');

      setSuccess(false);
      setWhatsappSent(false);
      setSosId(null);
    } catch (error) {
      console.error('Error resolving alert:', error);

      alert('Unable to cancel alert. Please try again.');
    }
  };

  // Fake Call
  const handleFakeCall = () => {
    setShowFakeCall(true);

    if (audioRef.current) {
      audioRef.current.play().catch((error) => {
        console.error('Ringtone error:', error);
      });
    }
  };

  const stopRingtone = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    setShowFakeCall(false);
  };

  const handleDecline = () => {
    stopRingtone();
  };

  const handleAccept = () => {
    stopRingtone();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex flex-col items-center justify-center p-6 relative font-['Poppins']">

      <h1 className="text-4xl font-bold text-purple-800 mb-2 drop-shadow-md">
        🚨 Women Safety
      </h1>

      <p className="text-gray-700 mb-8 whitespace-nowrap text-sm sm:text-base font-medium">
        Press the SOS button in case of emergency
      </p>

      {success ? (
        <div className="bg-white p-8 rounded-3xl shadow-2xl text-center max-w-md border-4 border-green-400">

          <p className="text-3xl text-green-600 font-bold mb-2">
            ✅ SOS Created!
          </p>

          <p className="text-gray-600 mb-3">
            Your emergency alert has been saved.
          </p>

          {whatsappSent ? (
            <p className="text-green-600 font-semibold mb-6">
              ✅ WhatsApp alert sent successfully.
            </p>
          ) : (
            <p className="text-red-600 font-semibold mb-6">
              ⚠️ WhatsApp message was not sent. Please contact emergency services directly.
            </p>
          )}

          {currentLocation && (
            <a
              href={`https://www.google.com/maps?q=${currentLocation.lat},${currentLocation.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-blue-600 underline mb-6"
            >
              📍 View Current Location
            </a>
          )}

          <button
            onClick={handleIAmSafe}
            className="w-full bg-green-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-600 transition shadow-lg"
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
            className="mt-10 bg-gradient-to-r from-purple-600 to-purple-800 text-white px-12 py-4 rounded-2xl font-bold text-lg hover:from-purple-700 hover:to-purple-900 transition shadow-lg"
          >
            📞 Fake Call
          </button>
        </div>
      )}

      {/* Fake Incoming Call */}
      {showFakeCall && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 backdrop-blur-sm">

          <div className="bg-white p-8 rounded-3xl text-center w-80 shadow-2xl border-4 border-gray-200">

            <p className="text-lg text-gray-500 mb-2 animate-bounce">
              📞 Incoming Call
            </p>

            <p className="text-5xl font-bold text-gray-800 mb-2">
              Dad
            </p>

            <p className="text-gray-500 mb-8 font-mono">
              +91 8973997743
            </p>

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
