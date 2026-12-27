import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { getSavedPlaces } from '../lib/places';

export default function ProfilePage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [savedCount, setSavedCount] = useState(0);

  // Hitung ulang favorit setiap kali Profil dibuka
  useFocusEffect(
    useCallback(() => {
      if (user) getSavedPlaces(user.id).then((list) => setSavedCount(list.length));
    }, [user])
  );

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
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.info}>{user.email}</Text>
        <Text style={styles.info}>Bergabung sejak {joined}</Text>
      </View>

      <TouchableOpacity style={styles.menuButton} onPress={() => router.push('/favorites')}>
        <Text style={styles.menuText}>❤️ Tempat favorit ({savedCount})</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={confirmLogout}>
        <Text style={styles.logoutText}>Keluar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F7', padding: 20 },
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