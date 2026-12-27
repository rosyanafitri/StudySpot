import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

// Agar notifikasi tetap muncul saat aplikasi sedang dibuka (foreground)
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// Siapkan channel Android, lalu minta izin notifikasi
export async function prepareNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Pengingat StudySpot',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6B81',
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

// Ambil ExponentPushToken untuk push jarak jauh
export async function registerForPushNotificationsAsync(): Promise<string> {
  if (Platform.OS === 'web') {
    throw new Error('Push token hanya bisa diambil di HP, bukan di web.');
  }
  if (!Device.isDevice) {
    throw new Error('Gunakan HP fisik, bukan emulator.');
  }
  if (!(await prepareNotifications())) {
    throw new Error('Izin notifikasi ditolak.');
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    throw new Error('projectId belum ada. Jalankan "eas init" dulu.');
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}