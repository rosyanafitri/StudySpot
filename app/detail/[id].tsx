import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { openLocationInMap, ExternalSpot } from '../../services/spotService';
import { categoryLabel, getSavedPlaces, toggleSavedPlace } from '../../lib/places';
import { useAuth } from '../../context/AuthContext';
import { RecommendedPlace, getRecommendedPlaces } from '../../lib/recommended';

export default function DetailPlacePage() {
  const { id, name, address, lat, lon, category, distance } = useLocalSearchParams<{
    id: string;
    name: string;
    address: string;
    lat: string;
    lon: string;
    category: string;
    distance?: string;
  }>();
  const { user, role } = useAuth();
  const [saved, setSaved] = useState(false);
  const [info, setInfo] = useState<RecommendedPlace | null>(null);
  const isRecommended = id?.startsWith('rec-') ?? false;

  // Tempat rekomendasi punya info fasilitas yang diisi creator
  useEffect(() => {
    setInfo(null);
    if (!isRecommended) return;
    getRecommendedPlaces()
      .then((list) => setInfo(list.find((p) => `rec-${p.id}` === id) ?? null))
      .catch(() => setInfo(null));
  }, [id, isRecommended]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        getSavedPlaces(user.id).then((list) => setSaved(list.some((p) => p.id === id)));
      }
    }, [user, id])
  );

  if (!name || !lat || !lon) {
    return (
      <View style={styles.screen}>
        <Text style={styles.empty}>Tempat tidak ditemukan.</Text>
      </View>
    );
  }

  const place: ExternalSpot = { id, name, address, lat, lon, category };

  const handleSave = async () => {
    if (!user) return;
    const list = await toggleSavedPlace(user.id, place);
    setSaved(list.some((p) => p.id === id));
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.meta}>
          {categoryLabel(category)}
          {distance ? ` • ${distance} km (garis lurus)` : ''}
        </Text>

        <Text style={styles.label}>Alamat lengkap</Text>
        <Text style={styles.value}>{address}</Text>

        <Text style={styles.label}>Koordinat</Text>
        <Text style={styles.value}>
          {lat}, {lon}
        </Text>

        {info ? (
          <>
            <Text style={styles.label}>Fasilitas</Text>
            <Text style={styles.value}>
              AC: {info.has_ac === null ? 'belum diisi' : info.has_ac ? 'ada' : 'tidak ada'}
            </Text>
            <Text style={styles.value}>WiFi: {info.wifi ?? 'belum diisi'}</Text>
            <Text style={styles.value}>Colokan: {info.power_outlets ?? 'belum diisi'}</Text>
            {info.description ? (
              <>
                <Text style={styles.label}>Catatan</Text>
                <Text style={styles.value}>{info.description}</Text>
              </>
            ) : null}
          </>
        ) : null}

        <Text style={styles.source}>
          {isRecommended ? 'Rekomendasi dari tim StudySpot' : 'Data dari OpenStreetMap'}
        </Text>
      </View>

      <TouchableOpacity style={styles.primary} onPress={() => openLocationInMap(lat, lon, name)}>
        <Text style={styles.primaryText}>Lihat di Peta ↗</Text>
      </TouchableOpacity>

      {role === 'user' ? (
        <TouchableOpacity style={styles.secondary} onPress={handleSave}>
          <Text style={styles.secondaryText}>
            {saved ? '❤️ Tersimpan di Favorit' : '🤍 Simpan ke Favorit'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9FA' },
  content: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFE4E8',
    marginBottom: 16,
  },
  name: { fontSize: 22, fontWeight: '800', color: '#222222' },
  meta: { fontSize: 13, color: '#E84A5F', fontWeight: '600', marginTop: 6 },
  label: { fontSize: 12, fontWeight: '700', color: '#888888', marginTop: 18 },
  value: { fontSize: 14, color: '#333333', marginTop: 4, lineHeight: 20 },
  source: { fontSize: 11, color: '#999999', marginTop: 20 },
  primary: {
    backgroundColor: '#FF6B81',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  secondary: {
    backgroundColor: '#FFE4E8',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  secondaryText: { color: '#E84A5F', fontWeight: 'bold', fontSize: 15 },
  empty: { textAlign: 'center', color: '#888888', marginTop: 40 },
});