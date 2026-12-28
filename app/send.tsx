import React, { useCallback, useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, View, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { RecommendedPlace, getRecommendedPlaces } from '../lib/recommended';

export default function SendNewsPage() {
  const { role } = useAuth();
  const [places, setPlaces] = useState<RecommendedPlace[]>([]);
  const [placeId, setPlaceId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');

  useFocusEffect(
    useCallback(() => {
      getRecommendedPlaces()
        .then(setPlaces)
        .catch(() => setStatus('Daftar tempat belum bisa dimuat.'));
    }, [])
  );

  if (role !== 'creator') {
    return (
      <View style={styles.screen}>
        <Text style={styles.status}>Halaman ini khusus creator.</Text>
      </View>
    );
  }

  // Memilih tempat sekaligus mengisi contoh judul dan pesan
  const choose = (place: RecommendedPlace) => {
    setPlaceId(place.id);
    setTitle('Tempat nugas baru!');
    setBody(`${place.name} sekarang ada di rekomendasi StudySpot.`);
  };

  // Minta persetujuan dulu, karena kabar yang terkirim tidak bisa ditarik kembali
  const confirmSend = () => {
    if (!placeId || !title.trim() || !body.trim()) {
      setStatus('Pilih tempat, lalu isi judul dan pesan.');
      return;
    }

    Alert.alert('Kirim kabar?', `"${title.trim()}" akan dikirim ke semua pengguna.`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Kirim', onPress: handleSend },
    ]);
  };

  const handleSend = async () => {
    setSending(true);
    setStatus('Mengirim...');
    try {
      const { data, error } = await supabase.functions.invoke('kirim-kabar', {
        body: { title, body, placeId },
      });
      if (error) {
        // Ambil pesan eror dari fungsi server kalau ada
        const detail = await (error as any).context?.json?.().catch(() => null);
        throw new Error(detail?.error ?? detail?.message ?? error.message);
      }
      setStatus(`Kabar terkirim ke ${data.sent} dari ${data.total} HP.`);
    } catch (error) {
      setStatus(error instanceof Error ? `Gagal: ${error.message}` : 'Gagal mengirim.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={styles.label}>Pilih tempat</Text>
      {places.length === 0 ? (
        <Text style={styles.hint}>Belum ada tempat. Tambahkan dulu di Kelola Tempat.</Text>
      ) : null}
      {places.map((place) => (
        <TouchableOpacity
          key={place.id}
          style={[styles.option, placeId === place.id && styles.optionActive]}
          onPress={() => choose(place)}
        >
          <Text style={styles.optionText}>
            {placeId === place.id ? '● ' : '○ '}
            {place.name}
          </Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.label}>Judul</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} maxLength={60} />

      <Text style={styles.label}>Pesan</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={body}
        onChangeText={setBody}
        maxLength={160}
        multiline
      />

      <TouchableOpacity
        style={[styles.button, sending && styles.disabled]}
        onPress={confirmSend}
        disabled={sending}
      >
        <Text style={styles.buttonText}>Kirim ke Semua Pengguna</Text>
      </TouchableOpacity>

      {status ? <Text style={styles.status}>{status}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9FA' },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '700', color: '#666666', marginBottom: 8, marginTop: 10 },
  hint: { fontSize: 13, color: '#888888' },
  option: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFE4E8',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  optionActive: { borderColor: '#FF6B81', backgroundColor: '#FFE4E8' },
  optionText: { fontSize: 14, fontWeight: '600', color: '#333333' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFE4E8',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#333333',
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#FF6B81',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 18,
  },
  disabled: { opacity: 0.65 },
  buttonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  status: { textAlign: 'center', color: '#666666', marginTop: 14, fontSize: 13 },
});