import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { getSavedPlaces } from '../lib/places';
import { supabase } from '../lib/supabase';

export default function ProfilePage() {
  const router = useRouter();
  const { user, role, signOut } = useAuth();
  const [savedCount, setSavedCount] = useState(0);

  // Hitung ulang favorit setiap kali Profil dibuka
  useFocusEffect(
    useCallback(() => {
      if (user) getSavedPlaces(user.id).then((list) => setSavedCount(list.length));
    }, [user])
  );

  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<Location.LocationObjectCoords | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [battery, setBattery] = useState('');
  const [batteryError, setBatteryError] = useState('');

  // Pengaturan akun
  const [newName, setNewName] = useState<string>(user?.user_metadata?.full_name ?? '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [nameStatus, setNameStatus] = useState('');
  const [passwordStatus, setPasswordStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const saveName = async () => {
    const value = newName.trim();
    if (!value) {
      setNameStatus('Nama tidak boleh kosong.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: value } });
    setNameStatus(error ? 'Nama belum bisa disimpan. Periksa internet.' : 'Nama berhasil diubah.');
    setSaving(false);
  };

  const savePassword = async () => {
    if (!user?.email) return;
    if (!oldPassword || newPassword.length < 6) {
      setPasswordStatus('Isi password lama, dan password baru minimal 6 karakter.');
      return;
    }
    setSaving(true);
    // Pastikan yang mengganti memang pemilik akun
    const check = await supabase.auth.signInWithPassword({ email: user.email, password: oldPassword });
    if (check.error) {
      setPasswordStatus('Password lama salah, atau tidak ada internet.');
    } else {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPasswordStatus('Gagal. Password baru harus berbeda dan cukup kuat.');
      } else {
        setOldPassword('');
        setNewPassword('');
        setPasswordStatus('Password berhasil diganti.');
      }
    }
    setSaving(false);
  };

  // Device Access: lokasi perangkat
  const checkLocation = async () => {
    setLocationLoading(true);
    setLocationError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationError('Izin lokasi ditolak.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords(position.coords);
      try {
        const [place] = await Location.reverseGeocodeAsync(position.coords);
        const parts = place
          ? [place.name, place.street, place.district, place.city, place.region, place.country]
          : [];
        setAddress(Array.from(new Set(parts.filter(Boolean))).join(', '));
      } catch {
        setAddress('');
      }
    } catch {
      setLocationError('Gagal mengambil lokasi perangkat.');
    } finally {
      setLocationLoading(false);
    }
  };

  // Device Access: informasi baterai
  const checkBattery = async () => {
    setBatteryError('');
    try {
      const level = await Battery.getBatteryLevelAsync();
      const state = await Battery.getBatteryStateAsync();
      if (level < 0) {
        setBatteryError('Informasi baterai tidak tersedia.');
        return;
      }
      const label =
        state === Battery.BatteryState.CHARGING
          ? 'sedang mengisi daya'
          : state === Battery.BatteryState.FULL
            ? 'baterai penuh'
            : state === Battery.BatteryState.UNPLUGGED
              ? 'tidak sedang mengisi daya'
              : 'status tidak diketahui';
      setBattery(`${Math.round(level * 100)}%, ${label}`);
    } catch {
      setBatteryError('Gagal mengambil informasi baterai.');
    }
  };

  if (!user) return null;

  const name: string = user.user_metadata?.full_name || 'Pengguna StudySpot';
  const joined = new Date(user.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const confirmLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar dari akun ini?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{name}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{role === 'creator' ? 'Creator' : 'Pengguna'}</Text>
        </View>
        <Text style={styles.info}>{user.email}</Text>
        <Text style={styles.info}>Bergabung sejak {joined}</Text>
      </View>

      {role === 'user' ? (
        <>
          <TouchableOpacity style={styles.menuButton} onPress={() => router.push('/favorites')}>
            <Text style={styles.menuText}>❤️ Tempat favorit ({savedCount})</Text>
          </TouchableOpacity>

          <View style={styles.deviceCard}>
            <Text style={styles.menuText}>📍 Lokasi Saya</Text>
            <TouchableOpacity
              style={styles.smallButton}
              onPress={checkLocation}
              disabled={locationLoading}
            >
              {locationLoading ? (
                <ActivityIndicator color="#E84A5F" />
              ) : (
                <Text style={styles.smallButtonText}>Gunakan Lokasi Saya</Text>
              )}
            </TouchableOpacity>
            {locationError ? <Text style={styles.error}>{locationError}</Text> : null}
            {coords ? (
              <>
                <Text style={styles.info}>{address || 'Alamat tidak tersedia'}</Text>
                <Text style={styles.info}>
                  Latitude {coords.latitude.toFixed(6)}, Longitude {coords.longitude.toFixed(6)}
                </Text>
                <Text style={styles.info}>
                  Akurasi{' '}
                  {coords.accuracy != null ? `±${Math.round(coords.accuracy)} meter` : 'tidak tersedia'}
                </Text>
              </>
            ) : null}
          </View>

          <View style={styles.deviceCard}>
            <Text style={styles.menuText}>🔋 Informasi Baterai</Text>
            <TouchableOpacity style={styles.smallButton} onPress={checkBattery}>
              <Text style={styles.smallButtonText}>Periksa Baterai</Text>
            </TouchableOpacity>
            {batteryError ? <Text style={styles.error}>{batteryError}</Text> : null}
            {battery ? <Text style={styles.info}>{battery}</Text> : null}
          </View>
        </>
      ) : null}

      <View style={styles.deviceCard}>
        <Text style={styles.menuText}>✏️ Ubah Nama</Text>
        <TextInput style={styles.input} value={newName} onChangeText={setNewName} maxLength={50} />
        <TouchableOpacity style={styles.smallButton} onPress={saveName} disabled={saving}>
          <Text style={styles.smallButtonText}>Simpan Nama</Text>
        </TouchableOpacity>
        {nameStatus ? <Text style={styles.info}>{nameStatus}</Text> : null}
      </View>

      <View style={styles.deviceCard}>
        <Text style={styles.menuText}>🔒 Ganti Password</Text>
        <TextInput
          style={styles.input}
          value={oldPassword}
          onChangeText={setOldPassword}
          placeholder="Password lama"
          placeholderTextColor="#999"
          secureTextEntry
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Password baru (min. 6 karakter)"
          placeholderTextColor="#999"
          secureTextEntry
          autoCapitalize="none"
        />
        <TouchableOpacity style={styles.smallButton} onPress={savePassword} disabled={saving}>
          <Text style={styles.smallButtonText}>Ganti Password</Text>
        </TouchableOpacity>
        {passwordStatus ? <Text style={styles.info}>{passwordStatus}</Text> : null}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={confirmLogout}>
        <Text style={styles.logoutText}>Keluar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F7' },
  content: { padding: 20, paddingBottom: 40 },
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFE4E8',
    marginBottom: 12,
  },
  smallButton: {
    backgroundColor: '#FFE4E8',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  smallButtonText: { color: '#E84A5F', fontWeight: '700', fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: '#FFE4E8',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
    fontSize: 14,
    color: '#333333',
  },
  error: { fontSize: 13, color: '#C62828', marginTop: 6 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFE4E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 30, fontWeight: 'bold', color: '#FF6B81' },
  name: { fontSize: 20, fontWeight: 'bold', color: '#333333', marginBottom: 6 },
  info: { fontSize: 13, color: '#777777', marginTop: 2 },
  roleBadge: {
    backgroundColor: '#FFE4E8',
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  roleText: { fontSize: 12, fontWeight: '700', color: '#E84A5F' },
  menuButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFE4E8',
    marginBottom: 12,
  },
  menuText: { fontSize: 14, fontWeight: '600', color: '#333333' },
  logoutButton: {
    backgroundColor: '#FF6B81',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  logoutText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
});