import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { FeedbackItem, deleteFeedback, getFeedbackList } from '../lib/feedback';

export default function FeedbackList() {
  const { user, role } = useAuth();
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [message, setMessage] = useState('Memuat...');

  const load = useCallback(async () => {
    try {
      setItems(await getFeedbackList());
      setMessage('Belum ada feedback 🌸');
    } catch {
      setItems([]);
      setMessage('Gagal memuat feedback. Periksa internet kamu.');
    }
  }, []);

  // Muat ulang setiap kali halaman dibuka atau akun berganti
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, user?.id])
  );

  const confirmDelete = (item: FeedbackItem) => {
    Alert.alert('Hapus feedback', 'Yakin ingin menghapus feedback ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteFeedback(item.id);
            await load();
          } catch {
            Alert.alert('Gagal', 'Feedback tidak bisa dihapus.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>
        {role === 'creator' ? 'Feedback semua pengguna' : 'Feedback yang kamu kirim'}
      </Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {role === 'creator' ? (
              <Text style={styles.name}>{item.user_name || 'Pengguna'}</Text>
            ) : null}
            <Text style={styles.text}>{item.message}</Text>
            <View style={styles.footer}>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleString('id-ID')}</Text>
              <TouchableOpacity onPress={() => confirmDelete(item)}>
                <Text style={styles.link}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>{message}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F7', padding: 16 },
  header: { fontSize: 15, fontWeight: '700', color: '#333333', marginBottom: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFE4E8',
  },
  name: { fontSize: 13, fontWeight: '700', color: '#E84A5F', marginBottom: 4 },
  text: { fontSize: 14, color: '#333333', marginBottom: 10, lineHeight: 20 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: 12, color: '#888888' },
  link: { color: '#FF6B81', fontWeight: '700', fontSize: 13 },
  empty: { textAlign: 'center', color: '#888888', marginTop: 40, fontSize: 14 },
});