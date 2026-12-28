import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import { prepareNotifications } from '../lib/notificationService';

const content = {
  title: 'Waktunya Nugas 📚',
  body: 'Yuk lanjut belajar di spot favoritmu!',
  data: { screen: '/favorites' },
};

export default function LocalNotificationPage() {
  const [status, setStatus] = useState('Belum ada notifikasi.');

  // Tampilkan jadwal yang masih aktif, walaupun halaman sempat ditutup
  useEffect(() => {
    Notifications.getAllScheduledNotificationsAsync()
      .then((list) => {
        if (list.length) setStatus(`Ada ${list.length} jadwal aktif.`);
      })
      .catch(() => {});
  }, []);

  // Cek izin dulu, lalu jalankan aksi dan tangkap error
  const run = async (action: () => Promise<void>) => {
    try {
      if (!(await prepareNotifications())) {
        setStatus('Izin ditolak, atau kamu sedang membuka di web.');
        return;
      }
      await action();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Terjadi kesalahan.');
    }
  };

  const sendNow = () =>
    run(async () => {
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: { channelId: 'default' },
      });
      setStatus('Notifikasi dikirim sekarang.');
    });

  // Jadwal lama dibatalkan dulu, supaya pengingat tidak pernah dobel
  const sendLater = () =>
    run(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 10,
          channelId: 'default',
        },
      });
      setStatus('Dijadwalkan 10 detik lagi.');
    });

  const sendDaily = () =>
    run(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 19,
          minute: 0,
          channelId: 'default',
        },
      });
      setStatus('Pengingat harian aktif pukul 19.00.');
    });

  const cancelAll = () =>
    run(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      setStatus('Semua jadwal dibatalkan.');
    });

  const buttons = [
    { label: 'Kirim Sekarang', onPress: sendNow },
    { label: 'Ingatkan 10 Detik Lagi', onPress: sendLater },
    { label: 'Pengingat Harian 19.00', onPress: sendDaily },
    { label: 'Batalkan Semua Jadwal', onPress: cancelAll },
  ];

  return (
    <View style={styles.container}>
      {buttons.map((button) => (
        <TouchableOpacity key={button.label} style={styles.button} onPress={button.onPress}>
          <Text style={styles.buttonText}>{button.label}</Text>
        </TouchableOpacity>
      ))}
      <Text style={styles.status}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#FFF5F7' },
  button: { backgroundColor: '#FF6B81', padding: 14, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: 'bold' },
  status: { textAlign: 'center', color: '#666666', marginTop: 8 },
});