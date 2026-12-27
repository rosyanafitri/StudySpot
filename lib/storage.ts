import AsyncStorage from '@react-native-async-storage/async-storage';
import { StudySpot } from '../types/spot';

export interface Feedback {
  id: string;
  text: string;
  date: string;
}

// Data disimpan di perangkat, dipisah per akun
async function readList<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T[]) : [];
}

export const getFavorites = (userId: string) => readList<StudySpot>(`favorites:${userId}`);

// Mengembalikan true kalau spot sekarang menjadi favorit
export async function toggleFavorite(userId: string, spot: StudySpot) {
  const list = await getFavorites(userId);
  const exists = list.some((item) => item.id === spot.id);
  const next = exists ? list.filter((item) => item.id !== spot.id) : [...list, spot];
  await AsyncStorage.setItem(`favorites:${userId}`, JSON.stringify(next));
  return !exists;
}

export const getFeedbacks = (userId: string) => readList<Feedback>(`feedback:${userId}`);

export async function addFeedback(userId: string, text: string) {
  const list = await getFeedbacks(userId);
  const item = { id: String(Date.now()), text, date: new Date().toLocaleString('id-ID') };
  await AsyncStorage.setItem(`feedback:${userId}`, JSON.stringify([item, ...list]));
}