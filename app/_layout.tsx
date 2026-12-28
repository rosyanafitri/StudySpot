import { useEffect, useRef, useState } from 'react';
import { Href, Stack, useRouter, useSegments } from 'expo-router';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator, Platform, Modal, Pressable } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '../context/AuthContext';
// Import ini sekaligus memasang notification handler sejak aplikasi dibuka
import '../lib/notificationService';
import { getRecommendedPlaces } from '../lib/recommended';

// Hanya tujuan yang dikenal yang boleh dibuka. Selain itu kembali ke Beranda.
function getMissionScreen(screen: unknown): Href {
  if (typeof screen !== 'string') return '/';
  const isKnown =
    ['/', '/favorites', '/local', '/push'].includes(screen) ||
    /^\/detail\/\d+$/.test(screen);
  return (isKnown ? screen : '/') as Href;
}

// Menu burger berbeda untuk setiap role
const USER_MENU = [
  { label: 'Beranda', href: '/' },
  { label: 'Favorit', href: '/favorites' },
  { label: 'Pengingat Belajar', href: '/local' },
  { label: 'Feedback', href: '/feedback' },
  { label: 'Profil', href: '/profile' },
] as const;

const CREATOR_MENU = [
  { label: 'Beranda', href: '/' },
  { label: 'Kelola Tempat', href: '/manage' },
  { label: 'Kirim Kabar', href: '/send' },
  { label: 'Feedback Pengguna', href: '/feedback-list' },
  { label: 'Push Token', href: '/push' },
  { label: 'Profil', href: '/profile' },
] as const;

function RootLayoutNav() {
  const router = useRouter();
  const segments = useSegments();
  const { user, role, loading } = useAuth();
  const menuItems = role === 'creator' ? CREATOR_MENU : USER_MENU;
  const handledId = useRef<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const openPage = (href: (typeof USER_MENU | typeof CREATOR_MENU)[number]['href']) => {
    setMenuOpen(false);
    if (href !== '/') router.push(href);
  };

  // Penerima notifikasi & perutean. Baru aktif setelah user login.
  useEffect(() => {
    if (Platform.OS === 'web' || loading || !user) return;

    // Kabar dari creator: cari tempatnya, lalu buka halaman detail
    const openNewsPlace = async (placeId: string) => {
      try {
        const place = (await getRecommendedPlaces()).find((p) => p.id === placeId);
        if (!place) return;
        router.push({
          pathname: '/detail/[id]',
          params: {
            id: `rec-${place.id}`,
            name: place.name,
            address: place.address,
            lat: String(place.lat),
            lon: String(place.lon),
            category: place.category,
          },
        });
      } catch (error) {
        console.log('Gagal membuka tempat dari notifikasi:', error);
      }
    };

    const routeToMissionScreen = (response: Notifications.NotificationResponse) => {
      const { identifier, content } = response.notification.request;
      const key = `${identifier}-${response.notification.date}`;
      if (handledId.current === key) return; // cegah halaman terbuka dua kali
      handledId.current = key;

      const placeId = content.data?.placeId;
      if (typeof placeId === 'string') {
        openNewsPlace(placeId);
      } else {
        router.push(getMissionScreen(content.data?.screen));
      }
      Notifications.clearLastNotificationResponseAsync();
    };

    // 1. Cold start: aplikasi dibuka dari notifikasi
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) routeToMissionScreen(response);
    });

    // 2. Foreground: notifikasi masuk saat aplikasi dibuka
    const received = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Notifikasi masuk:', notification.request.content);
    });

    // 3. Notifikasi diketuk (foreground atau background)
    const tapped = Notifications.addNotificationResponseReceivedListener(routeToMissionScreen);

    return () => {
      received.remove();
      tapped.remove();
    };
  }, [user, loading]);

  useEffect(() => {
    // Tunggu sampai pengecekan sesi dari SecureStore selesai
    if (loading) return;

    const inAuthGroup = segments[0] === 'login';

    if (!user && !inAuthGroup) {
      // Belum login dan mencoba mengakses halaman aplikasi -> arahkan ke /login
      router.replace('/login');
    } else if (user && inAuthGroup) {
      // Sudah login tapi masih berada di /login -> arahkan ke beranda
      router.replace('/');
    }
  }, [user, loading, segments]);

  // Tampilkan layar loading selagi mengecek sesi tersimpan
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B81" />
      </View>
    );
  }

  return (
    <>
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#FF6B81',
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        contentStyle: { backgroundColor: '#FFF9FA' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'StudySpot 🌸',
          headerLeft: () => (
            <TouchableOpacity
              style={styles.burger}
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Buka menu"
            >
              <Text style={styles.burgerText}>☰</Text>
            </TouchableOpacity>
          ),
        }}
      />
      <Stack.Screen name="detail/[id]" options={{ title: 'Detail Spot' }} />
      <Stack.Screen name="favorites" options={{ title: 'Spot Favorit' }} />
      <Stack.Screen name="feedback" options={{ title: 'Feedback' }} />
      <Stack.Screen name="feedback-list" options={{ title: 'Daftar Feedback' }} />
      <Stack.Screen name="login" options={{ title: 'Masuk Akun', headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: 'Profil' }} />
      <Stack.Screen name="manage" options={{ title: 'Kelola Tempat' }} />
      <Stack.Screen name="send" options={{ title: 'Kirim Kabar' }} />
      <Stack.Screen name="local" options={{ title: 'Notifikasi Lokal' }} />
      <Stack.Screen name="push" options={{ title: 'Push Token' }} />
    </Stack>

    <Modal
      visible={menuOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setMenuOpen(false)}
    >
      <View style={styles.overlay}>
        <View style={styles.drawer}>
          <Text style={styles.drawerTitle}>StudySpot 🌸</Text>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.href}
              style={styles.menuItem}
              onPress={() => openPage(item.href)}
            >
              <Text style={styles.menuText}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {/* Ketuk area gelap untuk menutup menu */}
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)} />
      </View>
    </Modal>
    </>
  );
}

export default function Layout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF9FA',
  },
  burger: {
    paddingRight: 16,
    paddingVertical: 4,
  },
  burgerText: {
    fontSize: 24,
    color: '#FF6B81',
  },
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawer: {
    width: '72%',
    backgroundColor: '#FFFFFF',
    paddingTop: 56,
    paddingHorizontal: 20,
  },
  drawerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FF6B81',
    marginBottom: 20,
  },
  menuItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE4E8',
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
});