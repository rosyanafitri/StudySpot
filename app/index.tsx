import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { openLocationInMap, ExternalSpot } from '../services/spotService';
import {
  Coords,
  categoryLabel,
  distanceKm,
  getSavedPlaces,
  searchPlaces,
  shortAddress,
  toggleSavedPlace,
} from '../lib/places';
import { RecommendedPlace, getRecommendedPlaces } from '../lib/recommended';
import { useAuth } from '../context/AuthContext';

export default function IndexPage() {
  const router = useRouter();
  const { user, role } = useAuth();
  const isUser = role === 'user';

  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<ExternalSpot[]>([]);
  const [origin, setOrigin] = useState<Coords | null>(null);
  const [title, setTitle] = useState('Kafe di Malang');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Perbarui tanda "Tersimpan" setiap kali Beranda dibuka
  useFocusEffect(
    useCallback(() => {
      if (user) getSavedPlaces(user.id).then((list) => setSavedIds(list.map((p) => p.id)));
    }, [user])
  );

  // Tempat rekomendasi dari creator, dimuat ulang setiap Beranda dibuka
  const [recommended, setRecommended] = useState<RecommendedPlace[]>([]);
  const [recommendedError, setRecommendedError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getRecommendedPlaces()
        .then((list) => {
          setRecommended(list);
          setRecommendedError(false);
        })
        .catch(() => setRecommendedError(true));
    }, [])
  );

  // Saring rekomendasi creator sesuai ketikan. Semua kata harus cocok.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shownRecommended = recommended.filter((place) => {
    const text = [place.name, place.address, place.category, categoryLabel(place.category)]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  const openRecommended = (place: RecommendedPlace) => {
    router.push({
      pathname: '/detail/[id]',
      params: {
        id: `rec-${place.id}`,
        name: place.name,
        address: place.address,
        lat: String(place.lat),
        lon: String(place.lon),
        category: place.category,
      },
    });
  };

  // Jalankan pencarian dan tangani loading serta error
  const load = async (label: string, action: () => Promise<void>) => {
    setTitle(label);
    setLoading(true);
    setError('');
    setPlaces([]);
    try {
      await action();
    } catch (e) {
      setError('Gagal memuat tempat. Periksa internet kamu, lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const searchByText = (text: string, label = `Hasil untuk "${text.trim()}"`) => {
    if (!text.trim() || loading) return;
    load(label, async () => {
      setOrigin(null);
      setPlaces(await searchPlaces(text.trim()));
    });
  };

  const searchNearby = (keyword: string, label: string) => {
    if (loading) return;
    load(`${label} di dekatmu`, async () => {
      setOrigin(null);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Izin lokasi ditolak. Aktifkan izin lokasi untuk mencari di dekatmu.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const results = await searchPlaces(keyword, coords);
      results.sort(
        (a, b) => distanceKm(coords, a.lat, a.lon) - distanceKm(coords, b.lat, b.lon)
      );
      setOrigin(coords);
      setPlaces(results);
    });
  };

  useEffect(() => {
    searchByText('cafe malang', 'Kafe di Malang');
  }, []);

  const openDetail = (place: ExternalSpot) => {
    const distance = origin ? distanceKm(origin, place.lat, place.lon).toFixed(1) : '';
    router.push({ pathname: '/detail/[id]', params: { ...place, distance } });
  };

  const handleSave = async (place: ExternalSpot) => {
    if (!user) return;
    const list = await toggleSavedPlace(user.id, place);
    setSavedIds(list.map((p) => p.id));
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Mau nugas di mana?</Text>

      <TextInput
        style={styles.input}
        placeholder="Cari kafe, perpustakaan, atau kota..."
        placeholderTextColor="#999"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        onSubmitEditing={() => searchByText(query)}
      />

      <View style={styles.row}>
        <TouchableOpacity style={styles.chip} onPress={() => searchNearby('cafe', 'Kafe')}>
          <Text style={styles.chipText}>📍 Kafe terdekat</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => searchNearby('library', 'Perpustakaan')}
        >
          <Text style={styles.chipText}>📍 Perpustakaan terdekat</Text>
        </TouchableOpacity>
      </View>

      {isUser ? (
        <TouchableOpacity style={styles.reminder} onPress={() => router.push('/local')}>
          <Text style={styles.reminderText}>🔔 Atur pengingat belajar</Text>
          <Text style={styles.link}>Buka</Text>
        </TouchableOpacity>
      ) : null}

      {recommendedError ? (
        <Text style={styles.message}>Rekomendasi StudySpot belum bisa dimuat.</Text>
      ) : null}

      {recommended.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>⭐ Rekomendasi StudySpot</Text>
          {shownRecommended.length === 0 ? (
            <Text style={styles.message}>Tidak ada rekomendasi yang cocok.</Text>
          ) : null}
          {shownRecommended.map((place) => (
            <TouchableOpacity
              key={place.id}
              style={styles.card}
              onPress={() => openRecommended(place)}
            >
              <Text style={styles.name}>{place.name}</Text>
              <Text style={styles.meta}>{categoryLabel(place.category)}</Text>
              <Text style={styles.address}>{place.address}</Text>
            </TouchableOpacity>
          ))}
        </>
      ) : null}

      <Text style={styles.sectionTitle}>{title}</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#FF6B81" style={styles.spinner} />
      ) : error ? (
        <Text style={styles.message}>{error}</Text>
      ) : places.length === 0 ? (
        <Text style={styles.message}>Tidak ada tempat ditemukan. Coba kata kunci lain.</Text>
      ) : (
        places.map((place) => (
          <TouchableOpacity
            key={place.id}
            style={styles.card}
            onPress={() => openDetail(place)}
          >
            <Text style={styles.name}>{place.name}</Text>
            <Text style={styles.meta}>
              {categoryLabel(place.category)}
              {origin ? ` • ${distanceKm(origin, place.lat, place.lon).toFixed(1)} km` : ''}
            </Text>
            <Text style={styles.address}>{shortAddress(place.address)}</Text>
            <View style={styles.actions}>
              {isUser ? (
                <TouchableOpacity onPress={() => handleSave(place)}>
                  <Text style={styles.link}>
                    {savedIds.includes(place.id) ? '❤️ Tersimpan' : '🤍 Simpan'}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={() => openLocationInMap(place.lat, place.lon, place.name)}
              >
                <Text style={styles.link}>Lihat peta ↗</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9FA' },
  content: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '800', color: '#222222', marginBottom: 14 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFE4E8',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#333333',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { backgroundColor: '#FFE4E8', paddingVertical: 9, paddingHorizontal: 14, borderRadius: 20 },
  chipText: { color: '#E84A5F', fontWeight: '700', fontSize: 13 },
  reminder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FFE4E8',
  },
  reminderText: { color: '#333333', fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333333', marginTop: 22, marginBottom: 12 },
  spinner: { marginTop: 20 },
  message: { textAlign: 'center', color: '#888888', fontSize: 14, marginTop: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFE4E8',
  },
  name: { fontSize: 15, fontWeight: 'bold', color: '#333333' },
  meta: { fontSize: 12, color: '#E84A5F', fontWeight: '600', marginTop: 4 },
  address: { fontSize: 12, color: '#666666', marginTop: 4, lineHeight: 17 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  link: { color: '#FF6B81', fontWeight: '700', fontSize: 13 },
});