import { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { registerForPushNotificationsAsync } from '../lib/notificationService';

export default function PushNotificationPage() {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('Token belum diambil.');

  const handleRegister = async () => {
    setLoading(true);
    try {
      setToken(await registerForPushNotificationsAsync());
      setStatus('Token berhasil didapat.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Gagal mengambil token.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(token);
    setStatus('Token disalin.');
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Ambil Token Push</Text>
        )}
      </TouchableOpacity>

      {token ? (
        <>
          <Text selectable style={styles.token}>{token}</Text>
          <TouchableOpacity style={styles.button} onPress={handleCopy}>
            <Text style={styles.buttonText}>Salin Token</Text>
          </TouchableOpacity>
        </>
      ) : null}

      <Text style={styles.status}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#FFF5F7' },
  button: { backgroundColor: '#FF6B81', padding: 14, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: 'bold' },
  token: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 14, color: '#333333' },
  status: { textAlign: 'center', color: '#666666' },
});