
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { signIn, signUp } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleAuth = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Silakan isi email dan password terlebih dahulu.');
      return;
    }

    if (isSignUp && !fullName.trim()) {
      setErrorMessage('Silakan isi nama lengkap kamu.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password minimal terdiri dari 6 karakter.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(
          email.trim(),
          password,
          fullName.trim()
        );

        if (error) {
          console.error('Sign up error:', error);
          setErrorMessage(error.message);
        } else {
          setSuccessMessage(
            'Pendaftaran berhasil! Jika konfirmasi email aktif, silakan cek inbox email kamu.'
          );

          setIsSignUp(false);
          setPassword('');
        }
      } else {
        const { error } = await signIn(
          email.trim(),
          password
        );

        if (error) {
          console.error('Sign in error:', error);
          setErrorMessage(error.message);
        }

        // Jika berhasil, AuthContext dan Route Guard
        // akan mengarahkan pengguna ke halaman Beranda.
      }
    } catch (error) {
      console.error('Authentication error:', error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat menghubungi server.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {isSignUp
            ? 'Daftar Akun StudySpot 🌸'
            : 'Masuk ke StudySpot 🌸'}
        </Text>

        <Text style={styles.subtitle}>
          {isSignUp
            ? 'Buat akun baru untuk menyimpan spot belajar favoritmu'
            : 'Masukkan email dan password untuk melanjutkan'}
        </Text>

        {isSignUp && (
          <TextInput
            style={styles.input}
            placeholder="Nama lengkap kamu..."
            placeholderTextColor="#999"
            value={fullName}
            onChangeText={setFullName}
            editable={!isSubmitting}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Masukkan email kamu..."
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoCorrect={false}
          editable={!isSubmitting}
        />

        <TextInput
          style={styles.input}
          placeholder="Masukkan password (min. 6 karakter)..."
          placeholderTextColor="#999"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          editable={!isSubmitting}
        />

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {errorMessage}
            </Text>
          </View>
        ) : null}

        {successMessage ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              {successMessage}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.loginButton,
            isSubmitting && styles.disabledButton,
          ]}
          onPress={handleAuth}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.loginButtonText}>
              {isSignUp ? 'Daftar Sekarang' : 'Masuk'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => {
            setIsSignUp(!isSignUp);
            setErrorMessage('');
            setSuccessMessage('');
          }}
          disabled={isSubmitting}
        >
          <Text style={styles.switchButtonText}>
            {isSignUp
              ? 'Sudah punya akun? Masuk di sini'
              : 'Belum punya akun? Daftar sekarang'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF5F7',
    justifyContent: 'center',
    padding: 20,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 24,
    elevation: 3,
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF6B81',
    textAlign: 'center',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    marginBottom: 20,
  },

  input: {
    backgroundColor: '#FFF5F7',
    borderColor: '#FFE4E8',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 14,
  },

  errorBox: {
    backgroundColor: '#FFE8E8',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },

  errorText: {
    color: '#D32F2F',
    fontSize: 13,
  },

  successBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },

  successText: {
    color: '#2E7D32',
    fontSize: 13,
  },

  loginButton: {
    backgroundColor: '#FF6B81',
    paddingVertical: 13,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },

  disabledButton: {
    opacity: 0.7,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },

  switchButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },

  switchButtonText: {
    color: '#FF6B81',
    fontSize: 13,
    fontWeight: '600',
  },
});
