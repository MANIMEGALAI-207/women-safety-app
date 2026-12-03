  // ✅ SOS actual function (Timeout Expired Fix + Fallback)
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

    let latitude = 11.0168; // Default Coimbatore (Fallback)
    let longitude = 76.9558;
    let locationFound = false;

    // 💡 GPS 30 seconds wait pandrom
    if (navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 30000, // 30 seconds
            maximumAge: 0
          });
        });
        
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
        locationFound = true;
        console.log("✅ Exact Location Found:", latitude, longitude);

      } catch (error) {
        console.log("⚠️ GPS Error (Timeout):", error.message);
        // GPS kidaikala na, default location (Coimbatore) use aagum
      }
    }

    // 🔴 Alert anuppu (Location kidaithalum, illanalum)
    try {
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
      alert('⚠️ SOS failed! Please check internet.');
      setLoading(false);
    }
  }, []);