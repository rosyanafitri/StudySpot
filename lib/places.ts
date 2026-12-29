import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExternalSpot } from '../services/spotService';
import { supabase } from './supabase';
import { getRecommendedPlaces } from './recommended';

// Favorit disimpan di Supabase (tabel saved_places). Salinan di HP dipakai saat offline.
const keyFor = (userId: string) => `places:${userId}`;

async function readCache(userId: string): Promise<ExternalSpot[]> {
  const raw = await AsyncStorage.getItem(keyFor(userId));
  return raw ? (JSON.parse(raw) as ExternalSpot[]) : [];
}

// Pindahkan favorit lama di HP ke akun, cukup sekali
async function migrateLocal(userId: string) {
  const flag = `places-migrated:${userId}`;
  if (await AsyncStorage.getItem(flag)) return;

  const local = await readCache(userId);
  if (local.length) {
    const { error } = await supabase.from('saved_places').upsert(
      local.map((place) => ({ user_id: userId, place_id: place.id, data: place }))
    );
    if (error) throw error;
  }
  await AsyncStorage.setItem(flag, '1');
}

// Samakan tempat rekomendasi dengan data terbaru dari creator
async function syncRecommended(list: ExternalSpot[]): Promise<ExternalSpot[]> {
  if (!list.some((place) => place.id.startsWith('rec-'))) return list;
  try {
    const latest = await getRecommendedPlaces();
    return list.flatMap((place) => {
      if (!place.id.startsWith('rec-')) return [place];
      const found = latest.find((item) => `rec-${item.id}` === place.id);
      if (!found) return []; // sudah dihapus creator
      return [{
        id: place.id,
        name: found.name,
        address: found.address,
        lat: String(found.lat),
        lon: String(found.lon),
        category: found.category,
      }];
    });
  } catch {
    return list;
  }
}

export async function getSavedPlaces(userId: string): Promise<ExternalSpot[]> {
  try {
    await migrateLocal(userId);
    const { data, error } = await supabase
      .from('saved_places')
      .select('data')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw error;

    const list = await syncRecommended(data.map((row) => row.data as ExternalSpot));
    await AsyncStorage.setItem(keyFor(userId), JSON.stringify(list));
    return list;
  } catch (error) {
    console.log('Favorit dimuat dari HP:', error);
    return readCache(userId);
  }
}

// Simpan kalau belum ada, hapus kalau sudah ada. Mengembalikan daftar terbaru.
export async function toggleSavedPlace(
  userId: string,
  place: ExternalSpot
): Promise<ExternalSpot[]> {
  const list = await getSavedPlaces(userId);
  const exists = list.some((item) => item.id === place.id);

  const { error } = exists
    ? await supabase.from('saved_places').delete().eq('user_id', userId).eq('place_id', place.id)
    : await supabase.from('saved_places').upsert({ user_id: userId, place_id: place.id, data: place });
  if (error) {
    Alert.alert('Gagal', 'Favorit tidak bisa diubah. Periksa internet, lalu coba lagi.');
    return list;
  }

  const next = exists
    ? list.filter((item) => item.id !== place.id)
    : [...list, place];
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(next));
  return next;
}

export interface Coords {
  latitude: number;
  longitude: number;
}

// Cari tempat di OpenStreetMap. Kalau "near" diisi, hanya di sekitar titik itu (sekitar 3 km).
// Melempar error kalau gagal, supaya halaman bisa menampilkan pesan.
export async function searchPlaces(query: string, near?: Coords): Promise<ExternalSpot[]> {
  let url =
    'https://nominatim.openstreetmap.org/search?format=json&limit=10' +
    `&q=${encodeURIComponent(query)}`;

  if (near) {
    const d = 0.03;
    url +=
      `&bounded=1&viewbox=${near.longitude - d},${near.latitude + d},` +
      `${near.longitude + d},${near.latitude - d}`;
  }

  const response = await fetch(url, { headers: { 'User-Agent': 'StudySpotApp/1.0' } });
  if (!response.ok) throw new Error(`Server Error: ${response.status}`);

  const data = await response.json();
  return data.map((item: any) => ({
    id: String(item.place_id),
    name: item.name || item.display_name.split(',')[0],
    address: item.display_name,
    lat: item.lat,
    lon: item.lon,
    category: item.type || 'tempat',
  }));
}

// Jarak garis lurus dalam kilometer
export function distanceKm(from: Coords, lat: string, lon: string) {
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(Number(lat) - from.latitude);
  const dLon = rad(Number(lon) - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.latitude)) * Math.cos(rad(Number(lat))) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

const CATEGORY_LABELS: Record<string, string> = {
  cafe: 'Kafe',
  library: 'Perpustakaan',
  coworking: 'Ruang Kerja Bersama',
  coworking_space: 'Ruang Kerja Bersama',
  restaurant: 'Restoran',
  university: 'Universitas',
  college: 'Perguruan Tinggi',
  school: 'Sekolah',
  park: 'Taman',
};

export const categoryLabel = (category: string) => CATEGORY_LABELS[category] ?? 'Tempat lain';

// Alamat pendek: buang nama tempat di depan, ambil tiga bagian berikutnya
export const shortAddress = (address: string) =>
  address.split(',').slice(1, 4).join(',').trim() || address;