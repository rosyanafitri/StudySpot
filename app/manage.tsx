import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import {
  PlaceCategory,
  RecommendedPlace,
  deleteRecommendedPlace,
  getRecommendedPlaces,
  saveRecommendedPlace,
} from '../lib/recommended';

const CATEGORIES: { value: PlaceCategory; label: string }[] = [
  { value: 'cafe', label: 'Kafe' },
  { value: 'library', label: 'Perpustakaan' },
  { value: 'coworking', label: 'Coworking' },
];

const EMPTY_FORM = {
  name: '',
  address: '',
  lat: '',
  lon: '',
  category: 'cafe' as PlaceCategory,
  wifi: '',
  power_outlets: '',
  has_ac: null as boolean | null,
  description: '',
};

const errorText = (error: unknown) =>
  (error as { message?: string })?.message ?? 'Terjadi kesalahan.';

export default function ManagePlacesPage() {
  const { role } = useAuth();
  const [places, setPlaces] = useState<RecommendedPlace[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    try {
      setPlaces(await getRecommendedPlaces());
    } catch (error) {
      Alert.alert('Gagal memuat', errorText(error));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (role !== 'creator') {
    return (
      <View style={styles.screen}>
        <Text style={styles.empty}>Halaman ini khusus creator.</Text>
      </View>
    );
  }

  const set = (key: keyof typeof EMPTY_FORM, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(undefined);
  };

  // Isi koordinat dari posisi HP (dipakai saat creator berada di tempatnya)
  const fillLocation = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Izin ditolak', 'Aktifkan izin lokasi.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setForm((current) => ({
        ...current,
        lat: coords.latitude.toFixed(6),
        lon: coords.longitude.toFixed(6),
      }));
    } catch (error) {
      Alert.alert('Gagal mengambil lokasi', errorText(error));
    }
  };

  const handleSave = async () => {
    const lat = Number(form.lat.replace(',', '.'));
    const lon = Number(form.lon.replace(',', '.'));

    if (!form.name.trim() || !form.address.trim()) {
      Alert.alert('Peringatan', 'Nama dan alamat wajib diisi.');
      return;
    }
    if (
      !form.lat.trim() ||
      !form.lon.trim() ||
      !(Math.abs(lat) <= 90) ||
      !(Math.abs(lon) <= 180)
    ) {
      Alert.alert('Peringatan', 'Koordinat belum benar.');
      return;
    }

    setSaving(true);
    try {
      await saveRecommendedPlace(
        {
          name: form.name.trim(),
          address: form.address.trim(),
          lat,
          lon,
          category: form.category,
          wifi: form.wifi.trim() || null,
          power_outlets: form.power_outlets.trim() || null,
          has_ac: form.has_ac,
          description: form.description.trim() || null,
        },
        editingId
      );
      resetForm();
      await load();
      Alert.alert('Berhasil', 'Tempat tersimpan.');
    } catch (error) {
      Alert.alert('Gagal menyimpan', errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (place: RecommendedPlace) => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    setEditingId(place.id);
    setForm({
      name: place.name,
      address: place.address,
      lat: String(place.lat),
      lon: String(place.lon),
      category: place.category,
      wifi: place.wifi ?? '',
      power_outlets: place.power_outlets ?? '',
      has_ac: place.has_ac,
      description: place.description ?? '',
    });
  };

  const confirmDelete = (place: RecommendedPlace) => {
    Alert.alert('Hapus tempat', `Hapus "${place.name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRecommendedPlace(place.id);
            if (editingId === place.id) resetForm();
            await load();
          } catch (error) {
            Alert.alert('Gagal menghapus', errorText(error));
          }
        },
      },
    ]);
  };

  const input = (key: 'name' | 'address' | 'lat' | 'lon' | 'wifi' | 'power_outlets' | 'description', placeholder: string) => (
    <TextInput
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor="#999"
      value={form[key]}
      onChangeText={(value) => set(key, value)}
    />
  );

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={label}
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={styles.heading}>{editingId ? 'Edit tempat' : 'Tambah tempat'}</Text>
      {input('name', 'Nama tempat *')}
      {input('address', 'Alamat *')}
      {input('lat', 'Latitude * (contoh -7.921000)')}
      {input('lon', 'Longitude * (contoh 112.598000)')}
      <TouchableOpacity style={styles.locationButton} onPress={fillLocation}>
        <Text style={styles.link}>📍 Pakai lokasi saya sekarang</Text>
      </TouchableOpacity>

      <Text style={styles.label}>Kategori</Text>
      <View style={styles.row}>
        {CATEGORIES.map((c) =>
          chip(c.label, form.category === c.value, () => set('category', c.value))
        )}
      </View>

      <Text style={styles.label}>AC</Text>
      <View style={styles.row}>
        {chip('Ada AC', form.has_ac === true, () => set('has_ac', true))}
        {chip('Tanpa AC', form.has_ac === false, () => set('has_ac', false))}
      </View>

      {input('wifi', 'WiFi (contoh: cepat, gratis)')}
      {input('power_outlets', 'Colokan (contoh: banyak)')}
      {input('description', 'Catatan singkat')}

      <TouchableOpacity style={styles.primary} onPress={handleSave} disabled={saving}>
        <Text style={styles.primaryText}>{saving ? 'Menyimpan...' : 'Simpan Tempat'}</Text>
      </TouchableOpacity>
      {editingId ? (
        <TouchableOpacity style={styles.locationButton} onPress={resetForm}>
          <Text style={styles.link}>Batal edit</Text>
        </TouchableOpacity>
      ) : null}

      <Text style={styles.heading}>Daftar rekomendasi ({places.length})</Text>
      {places.map((place) => (
        <View key={place.id} style={styles.card}>
          <Text style={styles.name}>{place.name}</Text>
          <Text style={styles.address}>{place.address}</Text>
          <View style={styles.actions}>
            <TouchableOpacity onPress={() => startEdit(place)}>
              <Text style={styles.link}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => confirmDelete(place)}>
              <Text style={styles.link}>Hapus</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9FA' },
  content: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 18, fontWeight: '800', color: '#222222', marginBottom: 12, marginTop: 8 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFE4E8',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#333333',
    marginBottom: 10,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#666666', marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { backgroundColor: '#FFE4E8', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18 },
  chipActive: { backgroundColor: '#FF6B81' },
  chipText: { color: '#E84A5F', fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: '#FFFFFF' },
  locationButton: { alignItems: 'center', paddingVertical: 10, marginBottom: 10 },
  primary: {
    backgroundColor: '#FF6B81',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFE4E8',
  },
  name: { fontSize: 15, fontWeight: 'bold', color: '#333333' },
  address: { fontSize: 12, color: '#666666', marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  link: { color: '#FF6B81', fontWeight: '700', fontSize: 13 },
  empty: { textAlign: 'center', color: '#888888', marginTop: 40 },
});