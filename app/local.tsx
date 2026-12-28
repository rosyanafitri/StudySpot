import { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { prepareNotifications } from '../lib/notificationService';
import { useAuth } from '../context/AuthContext';

const content = {
  title: 'Waktunya Nugas 📚',
  body: 'Yuk lanjut belajar di spot favoritmu!',
  data: { screen: '/favorites' },
};

// Nomor hari versi Expo: 1 = Minggu, 2 = Senin, ... 7 = Sabtu
const DAYS = [
  { id: 2, label: 'Sen' },
  { id: 3, label: 'Sel' },
  { id: 4, label: 'Rab' },
  { id: 5, label: 'Kam' },
  { id: 6, label: 'Jum' },
  { id: 7, label: 'Sab' },
  { id: 1, label: 'Min' },
];

const pad = (value: number) => String(value).padStart(2, '0');

const describe = (days: number[], hour: number, minute: number) => {
  const names =
    days.length === 7
      ? 'Setiap hari'
      : DAYS.filter((d) => days.includes(d.id)).map((d) => d.label).join(', ');
  return `${names} pukul ${pad(hour)}.${pad(minute)}`;
};

// Cek izin dulu, lalu jalankan aksi dan tangkap error
function useRunner(setStatus: (text: string) => void) {
  return async (action: () => Promise<void>) => {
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
}

// ===== USER: jadwal jam belajar =====
function StudySchedule({ userId }: { userId: string }) {
  const [hour, setHour] = useState('19');
  const [minute, setMinute] = useState('00');
  const [days, setDays] = useState<number[]>([]);
  const [status, setStatus] = useState('Belum ada jadwal.');
  const run = useRunner(setStatus);
  const storageKey = `reminder:${userId}`;

  // Tampilkan lagi jadwal yang pernah disimpan
  useEffect(() => {
    AsyncStorage.getItem(storageKey).then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw);
      setHour(pad(saved.hour));
      setMinute(pad(saved.minute));
      setDays(saved.days);
      setStatus(`Jadwal aktif: ${describe(saved.days, saved.hour, saved.minute)}`);
    });
  }, [storageKey]);

  const toggleDay = (id: number) =>
    setDays((list) => (list.includes(id) ? list.filter((d) => d !== id) : [...list, id]));

  // Hapus jadwal belajar lama. Notifikasi percobaan creator ("test-") tidak disentuh.
  const clearSchedule = async () => {
    const list = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      list
        .filter((item) => !item.identifier.startsWith('test-'))
        .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
    );
  };

  const save = () =>
    run(async () => {
      const h = Number(hour);
      const m = Number(minute);
      const valid =
        hour !== '' && minute !== '' && Number.isInteger(h) && Number.isInteger(m) &&
        h >= 0 && h <= 23 && m >= 0 && m <= 59;
      if (!valid) {
        setStatus('Jam harus 0-23 dan menit 0-59.');
        return;
      }
      if (days.length === 0) {
        setStatus('Pilih minimal satu hari.');
        return;
      }

      await clearSchedule();
      for (const weekday of days) {
        await Notifications.scheduleNotificationAsync({
          identifier: `study-${weekday}`,
          content,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday,
            hour: h,
            minute: m,
            channelId: 'default',
          },
        });
      }
      await AsyncStorage.setItem(storageKey, JSON.stringify({ days, hour: h, minute: m }));
      setStatus(`Jadwal aktif: ${describe(days, h, m)}`);
    });

  const remove = () =>
    run(async () => {
      await clearSchedule();
      await AsyncStorage.removeItem(storageKey);
      setDays([]);
      setStatus('Jadwal dihapus.');
    });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Jam belajar</Text>
      <View style={styles.row}>
        <TextInput style={styles.time} value={hour} onChangeText={setHour} keyboardType="number-pad" maxLength={2} />
        <Text style={styles.colon}>:</Text>
        <TextInput style={styles.time} value={minute} onChangeText={setMinute} keyboardType="number-pad" maxLength={2} />
      </View>

      <Text style={styles.label}>Hari</Text>
      <View style={styles.row}>
        {DAYS.map((day) => {
          const active = days.includes(day.id);
          return (
            <TouchableOpacity
              key={day.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => toggleDay(day.id)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{day.label}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity style={styles.chip} onPress={() => setDays(DAYS.map((d) => d.id))}>
          <Text style={styles.chipText}>Setiap hari</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.button} onPress={save}>
        <Text style={styles.buttonText}>Simpan Jadwal</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={remove}>
        <Text style={styles.buttonText}>Hapus Jadwal</Text>
      </TouchableOpacity>
      <Text style={styles.status}>{status}</Text>
    </ScrollView>
  );
}

// ===== CREATOR: percobaan notifikasi (Modul 6) =====
function NotificationTest() {
  const [status, setStatus] = useState('Belum ada notifikasi.');
  const run = useRunner(setStatus);

  const sendNow = () =>
    run(async () => {
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: { channelId: 'default' },
      });
      setStatus('Notifikasi dikirim sekarang.');
    });

  // ID yang sama otomatis mengganti jadwal lama, jadi tidak dobel
  const sendLater = () =>
    run(async () => {
      await Notifications.scheduleNotificationAsync({
        identifier: 'test-later',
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
      await Notifications.scheduleNotificationAsync({
        identifier: 'test-daily',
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

  const cancelTests = () =>
    run(async () => {
      await Notifications.cancelScheduledNotificationAsync('test-later');
      await Notifications.cancelScheduledNotificationAsync('test-daily');
      setStatus('Jadwal percobaan dibatalkan.');
    });

  const buttons = [
    { label: 'Kirim Sekarang', onPress: sendNow },
    { label: 'Ingatkan 10 Detik Lagi', onPress: sendLater },
    { label: 'Pengingat Harian 19.00', onPress: sendDaily },
    { label: 'Batalkan Jadwal', onPress: cancelTests },
  ];

  return (
    <View style={[styles.screen, styles.center]}>
      {buttons.map((button) => (
        <TouchableOpacity key={button.label} style={styles.button} onPress={button.onPress}>
          <Text style={styles.buttonText}>{button.label}</Text>
        </TouchableOpacity>
      ))}
      <Text style={styles.status}>{status}</Text>
    </View>
  );
}

export default function LocalNotificationPage() {
  const { user, role } = useAuth();
  if (!user) return null;
  return role === 'creator' ? <NotificationTest /> : <StudySchedule userId={user.id} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF5F7' },
  content: { padding: 24, gap: 12 },
  center: { justifyContent: 'center', padding: 24, gap: 12 },
  label: { fontSize: 14, fontWeight: '700', color: '#333333' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  time: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#FFE4E8', borderRadius: 14,
    width: 80, paddingVertical: 12, textAlign: 'center', fontSize: 22, color: '#333333',
  },
  colon: { fontSize: 22, fontWeight: 'bold', color: '#333333' },
  chip: { backgroundColor: '#FFE4E8', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20 },
  chipActive: { backgroundColor: '#FF6B81' },
  chipText: { color: '#E84A5F', fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: '#FFFFFF' },
  button: { backgroundColor: '#FF6B81', padding: 14, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: 'bold' },
  status: { textAlign: 'center', color: '#666666', marginTop: 8 },
});