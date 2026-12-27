import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Feedback, getFeedbacks } from '../lib/storage';

export default function FeedbackList() {
  const { user } = useAuth();
  const [items, setItems] = useState<Feedback[]>([]);

  // Muat ulang setiap kali halaman ini dibuka
  useFocusEffect(
    useCallback(() => {
      if (user) getFeedbacks(user.id).then(setItems);
    }, [user])
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.text}>{item.text}</Text>
            <Text style={styles.date}>{item.date}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Belum ada feedback 🌸</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F7', padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFE4E8',
  },
  text: { fontSize: 14, color: '#333333', marginBottom: 8, lineHeight: 20 },
  date: { fontSize: 12, color: '#888888' },
  empty: { textAlign: 'center', color: '#888888', marginTop: 40, fontSize: 14 },
});