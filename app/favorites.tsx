import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { categoryLabel, getSavedPlaces, shortAddress, toggleSavedPlace } from '../lib/places';
import { ExternalSpot, openLocationInMap } from '../services/spotService';
import { useAuth } from '../context/AuthContext';

export default function FavoritesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [places, setPlaces] = useState<ExternalSpot[]>([]);

  // Muat ulang setiap kali halaman ini dibuka
  useFocusEffect(
    useCallback(() => {
      if (user) getSavedPlaces(user.id).then(setPlaces);
    }, [user])
  );

  const handleRemove = (place: ExternalSpot) => {
    Alert.alert('Hapus favorit', `Hapus "${place.name}" dari favorit?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          if (user) setPlaces(await toggleSavedPlace(user.id, place));
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Spot Favorit Pilihan Kamu 💖</Text>

      <FlatList
        data={places}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              router.push({ pathname: '/detail/[id]', params: { ...item } })
            }
          >
            <Text style={styles.name}>📍 {item.name}</Text>
            <Text style={styles.address}>
              {categoryLabel(item.category)} • {shortAddress(item.address)}
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => openLocationInMap(item.lat, item.lon, item.name)}>
                <Text style={styles.link}>Lihat peta ↗</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleRemove(item)}>
                <Text style={styles.link}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Belum ada spot favorit yang ditambahkan 🌸</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>⬅️ Kembali ke Beranda</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF5F7',
    padding: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B81',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFE4E8',
  },
  name: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 6,
  },
  address: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 17,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  link: {
    color: '#FF6B81',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    color: '#888888',
    fontSize: 14,
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: '#FFE4E8',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  backButtonText: {
    color: '#FF6B81',
    fontWeight: 'bold',
    fontSize: 14,
  },
});