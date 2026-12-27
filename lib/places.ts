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