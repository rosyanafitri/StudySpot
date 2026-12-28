import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { sendFeedback } from '../lib/feedback';

export default function Feedback() {
  const router = useRouter();
  const { user, role } = useAuth();
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    const text = feedback.trim();

    if (!text) {
      Alert.alert('Peringatan', 'Silakan isi feedback kamu terlebih dahulu!');
      return;
    }

    if (text.length < 10) {
      Alert.alert('Peringatan', 'Feedback minimal 10 karakter!');
      return;
    }

    if (!user) return;

    setSaving(true);
    try {
      await sendFeedback(text, user.user_metadata?.full_name || 'Pengguna');
      setFeedback('');
      Alert.alert('Berhasil', 'Feedback berhasil dikirim!');
    } catch (error) {
      Alert.alert('Gagal', 'Feedback tidak bisa dikirim. Periksa internet, lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  // Creator hanya memantau, tidak mengirim feedback
  if (role === 'creator') return <Redirect href="/feedback-list" />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bagaimana pengalamanmu? 💬</Text>

      <TextInput
        style={styles.input}
        value={feedback}
        onChangeText={setFeedback}
        placeholder="Masukkan feedback (min. 10 karakter)"
        placeholderTextColor="#999"
        multiline
      />

      <TouchableOpacity
        style={[styles.button, saving && styles.disabled]}
        onPress={handleSubmit}
        disabled={saving}
      >
        <Text style={styles.buttonText}>Kirim Feedback</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.linkButton} onPress={() => router.push('/feedback-list')}>
        <Text style={styles.linkText}>
          Lihat feedback saya
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F7', padding: 20 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#FF6B81', marginBottom: 14 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFE4E8',
    borderRadius: 16,
    padding: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#333333',
    marginBottom: 14,
  },
  button: {
    backgroundColor: '#FF6B81',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  disabled: { opacity: 0.65 },
  buttonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  linkButton: { alignItems: 'center', paddingVertical: 14 },
  linkText: { color: '#FF6B81', fontWeight: '700', fontSize: 14 },
});