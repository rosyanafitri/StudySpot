import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExternalSpot } from '../services/spotService';

// Tempat asli OpenStreetMap yang disimpan, dipisah per akun
const keyFor = (userId: string) => `places:${userId}`;

export async function getSavedPlaces(userId: string): Promise<ExternalSpot[]> {
  const raw = await AsyncStorage.getItem(keyFor(userId));
  return raw ? (JSON.parse(raw) as ExternalSpot[]) : [];
}

// Simpan kalau belum ada, hapus kalau sudah ada. Mengembalikan daftar terbaru.
export async function toggleSavedPlace(
  userId: string,
  place: ExternalSpot
): Promise<ExternalSpot[]> {
  const list = await getSavedPlaces(userId);
  const exists = list.some((item) => item.id === place.id);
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