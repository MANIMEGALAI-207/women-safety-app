import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import * as Location from 'expo-location';
import axios from 'axios';
import { useAudioPlayer } from 'expo-audio';

export default function HomeScreen() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);

  // Ringtone Player
  const player = useAudioPlayer(require('../../assets/universfield-ringtone-091-496417.mp3'));

  const handleSOS = async () => {
    setLoading(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission needed');
        setLoading(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      await axios.post('https://women-safety-backend-1-34sx.onrender.com/api/sos/create/', {
        lat: latitude,
        lng: longitude,
      });

      setSuccess(true);
    } catch (error) {
      Alert.alert('Error', 'SOS send aagala. Backend check pannunga.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleFakeCall = async () => {
    setShowFakeCall(true);
    try {
      player.seekTo(0);
      player.play();
    } catch (error) {
      console.error('Ringtone error:', error);
    }
  };

  const handleDecline = () => {
    player.pause();
    setShowFakeCall(false);
  };

  const handleAccept = () => {
    player.pause();
    setShowFakeCall(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🚨 Women Safety</Text>
      <Text style={styles.subText}>Press SOS in emergency</Text>

      {success ? (
        <View style={styles.successContainer}>
          <Text style={styles.successText}>✅ SOS Alert Sent!</Text>
          <Text style={styles.subText}>Police will arrive soon.</Text>
        </View>
      ) : (
        <View>
          <TouchableOpacity style={styles.sosButton} onPress={handleSOS} disabled={loading}>
            <Text style={styles.sosText}>{loading ? 'Sending...' : 'SOS'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.fakeCallButton} onPress={handleFakeCall}>
            <Text style={styles.fakeCallText}>📞 Fake Call</Text>
          </TouchableOpacity>
        </View>
      )}

      {showFakeCall && (
        <View style={styles.fakeCallOverlay}>
          <View style={styles.fakeCallBox}>
            <Text style={styles.incomingText}>📞 Incoming Call</Text>
            <Text style={styles.callerName}>Dad</Text>
            <Text style={styles.callerNumber}>+91 8973997743</Text>

            <View style={styles.fakeCallButtons}>
              <TouchableOpacity style={styles.declineButton} onPress={handleDecline}>
                <Text style={styles.callButtonText}>Decline</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.acceptButton} onPress={handleAccept}>
                <Text style={styles.callButtonText}>Accept</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fce7f3', alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 36, fontWeight: 'bold', color: '#9333ea', marginBottom: 8 },
  subText: { fontSize: 16, color: '#666', marginBottom: 40 },
  sosButton: { width: 220, height: 220, borderRadius: 110, backgroundColor: '#dc2626', alignItems: 'center', justifyContent: 'center', elevation: 8 },
  sosText: { color: 'white', fontSize: 36, fontWeight: 'bold' },
  fakeCallButton: { marginTop: 20, backgroundColor: '#8b5cf6', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 10, alignItems: 'center' },
  fakeCallText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  successContainer: { alignItems: 'center' },
  successText: { fontSize: 28, fontWeight: 'bold', color: '#16a34a', marginBottom: 16 },
  fakeCallOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  fakeCallBox: { backgroundColor: 'white', padding: 30, borderRadius: 20, alignItems: 'center', width: '80%' },
  incomingText: { fontSize: 18, color: '#666', marginBottom: 10 },
  callerName: { fontSize: 36, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  callerNumber: { fontSize: 16, color: '#888', marginBottom: 40 },
  fakeCallButtons: { flexDirection: 'row', gap: 20 },
  declineButton: { backgroundColor: '#ef4444', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 50 },
  acceptButton: { backgroundColor: '#22c55e', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 50 },
  callButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
});