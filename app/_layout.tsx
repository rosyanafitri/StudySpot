import { useEffect, useRef } from 'react';
import { Href, Stack, useRouter, useSegments } from 'expo-router';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '../context/AuthContext';
// Import ini sekaligus memasang notification handler sejak aplikasi dibuka
import '../lib/notificationService';

// Hanya tujuan yang dikenal yang boleh dibuka. Selain itu kembali ke Beranda.
function getMissionScreen(screen: unknown): Href {
  if (typeof screen !== 'string') return '/';
  const isKnown =
    ['/', '/favorites', '/local', '/push'].includes(screen) ||
    /^\/detail\/\d+$/.test(screen);
  return (isKnown ? screen : '/') as Href;
}

function RootLayoutNav() {
  const router = useRouter();
  const segments = useSegments();
  const { user, loading, signOut } = useAuth();
  const handledId = useRef<string | null>(null);

  // Penerima notifikasi & perutean. Baru aktif setelah user login.
  useEffect(() => {
    if (Platform.OS === 'web' || loading || !user) return;

    const routeToMissionScreen = (response: Notifications.NotificationResponse) => {
      const { identifier, content } = response.notification.request;
      const key = `${identifier}-${response.notification.date}`;
      if (handledId.current === key) return; // cegah halaman terbuka dua kali
      handledId.current = key;

      router.push(getMissionScreen(content.data?.screen));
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
          headerRight: () => (
            <View style={styles.navLinks}>
              <TouchableOpacity onPress={() => router.push('/')}>
                <Text style={[styles.navLinkText, styles.activeNavLink]}>Beranda</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/favorites')}>
                <Text style={styles.navLinkText}>Favorit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/profile')}>
                <Text style={styles.navLinkText}>Profil</Text>
              </TouchableOpacity>

              {user ? (
                <TouchableOpacity
                  style={styles.logoutBtn}
                  onPress={async () => {
                    await signOut();
                  }}
                >
                  <Text style={styles.logoutBtnText}>Keluar</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.loginBtn}
                  onPress={() => router.push('/login')}
                >
                  <Text style={styles.loginBtnText}>Masuk</Text>
                </TouchableOpacity>
              )}
            </View>
          ),
        }}
      />
      <Stack.Screen name="detail/[id]" options={{ title: 'Detail Spot' }} />
      <Stack.Screen name="favorites" options={{ title: 'Spot Favorit' }} />
      <Stack.Screen name="login" options={{ title: 'Masuk Akun', headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: 'Profil' }} />
      <Stack.Screen
        name="local"
        options={{
          title: 'Notifikasi Lokal',
          headerRight: () => (
            <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/push')}>
              <Text style={styles.loginBtnText}>Push</Text>
            </TouchableOpacity>
          ),
        }}
      />
      <Stack.Screen name="push" options={{ title: 'Push Token' }} />
    </Stack>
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
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
    marginRight: 24,
  },
  navLinkText: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
  },
  activeNavLink: {
    color: '#FF6B81',
    fontWeight: '700',
  },
  loginBtn: {
    backgroundColor: '#FF6B81',
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginLeft: 8,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  logoutBtn: {
    backgroundColor: '#FFE5E9',
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginLeft: 8,
  },
  logoutBtnText: {
    color: '#FF6B81',
    fontWeight: '600',
    fontSize: 13,
  },
});