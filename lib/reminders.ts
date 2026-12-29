import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

// Pasang hanya jadwal belajar milik akun yang sedang login.
// Tanpa userId (sudah logout), semua jadwal belajar dihentikan.
export async function syncReminders(userId?: string) {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((item) => item.identifier.startsWith('study-'))
        .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
    );
    if (!userId) return;

    // Jadwal yang disimpan halaman Pengingat Belajar
    const raw = await AsyncStorage.getItem(`reminder:${userId}`);
    if (!raw) return;
    const { days, hour, minute } = JSON.parse(raw);

    for (const weekday of days as number[]) {
      await Notifications.scheduleNotificationAsync({
        identifier: `study-${weekday}`,
        content: {
          title: 'Waktunya Nugas 📚',
          body: 'Yuk lanjut belajar di spot favoritmu!',
          data: { screen: '/favorites' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour,
          minute,
          channelId: 'default',
        },
      });
    }
  } catch (error) {
    console.log('Pengingat belum bisa diatur:', error);
  }
}