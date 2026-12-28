import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { registerForPushNotificationsAsync } from './notificationService';

const KEY = 'push-token';

// Daftarkan token HP ini ke akun yang sedang login
export async function registerDevice() {
  try {
    const token = await registerForPushNotificationsAsync();
    const { error } = await supabase.rpc('register_push_token', { p_token: token });
    if (error) throw error;
    await AsyncStorage.setItem(KEY, token);
  } catch (error) {
    // Aplikasi tetap bisa dipakai walaupun pendaftaran gagal
    console.log('Token push belum terdaftar:', error);
  }
}

// Hapus token saat keluar, supaya HP ini tidak lagi menerima kabar untuk akun tersebut
export async function unregisterDevice() {
  try {
    const token = await AsyncStorage.getItem(KEY);
    if (!token) return;
    await supabase.from('push_tokens').delete().eq('token', token);
    await AsyncStorage.removeItem(KEY);
  } catch (error) {
    console.log('Token push belum terhapus:', error);
  }
}