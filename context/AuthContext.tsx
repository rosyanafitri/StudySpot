import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { registerDevice, unregisterDevice } from '../lib/pushTokens';
import { syncReminders } from '../lib/reminders';

export type Role = 'user' | 'creator';

interface AuthContextType {
  user: User | null;
  role: Role;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [role, setRole] = useState<Role>('user');

  useEffect(() => {
    // 1. Cek sesi aktif saat aplikasi pertama kali dibuka
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        setUser(session?.user ?? null);
      } catch (error) {
        console.error('Error mengambil sesi awal:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // 2. Real-time Session Subscription: pantau setiap perubahan status login/logout
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Ambil role dari database setiap kali akun yang login berganti
  const userId = user?.id;
  useEffect(() => {
    let active = true;
    setRole('user');
    if (!userId) return;

    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('Gagal membaca role:', error.message);
        if (active && data?.role === 'creator') setRole('creator');
      });

    return () => {
      active = false;
    };
  }, [userId]);

  // Daftarkan HP ini untuk menerima kabar setiap kali ada akun yang login
  useEffect(() => {
    if (userId) registerDevice();
  }, [userId]);

  // Pengingat belajar ikut akun: berhenti saat logout, aktif lagi saat login
  useEffect(() => {
    if (!loading) syncReminders(userId);
  }, [userId, loading]);

  // Fungsi Login (Sign In)
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  // Fungsi Daftar Akun Baru (Sign Up)
  const signUp = async (email: string, password: string, fullName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || '',
        },
      },
    });
    return { error };
  };

  // Fungsi Keluar (Sign Out)
  const signOut = async () => {
    // Hapus token, tapi jangan sampai logout tertahan lebih dari 3 detik
    await Promise.race([
      unregisterDevice(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);

    // 'local' = keluar dari HP ini saja
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) Alert.alert('Gagal keluar', error.message);
  };

  return (
    <AuthContext.Provider value={{ user, role, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook agar mudah dipanggil di halaman mana pun
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return context;
};