# StudySpot

Aplikasi mobile untuk membantu mahasiswa dan pelajar menemukan tempat belajar yang nyaman, seperti kafe, perpustakaan, dan coworking space.

Project mata kuliah Pemrograman Mobile.

## Anggota Kelompok
- Amanda Putri Agustina (202410370110305)
- Rosyana Fitri Satriyo (202410370110305)
- Rizka Amelia Rusadi (202410370110314)

## Fitur

### User
- Daftar, masuk, ganti nama dan password, keluar
- Cari tempat berdasarkan nama atau kota
- Cari kafe atau perpustakaan terdekat beserta jaraknya
- Lihat rekomendasi StudySpot beserta info fasilitas (AC, WiFi, colokan)
- Buka lokasi tempat di peta
- Simpan tempat favorit
- Jadwal pengingat belajar mingguan
- Kirim, lihat, dan hapus feedback sendiri
- Lihat lokasi saya dan informasi baterai

### Creator
- Tambah, edit, dan hapus tempat rekomendasi
- Kirim kabar (push notification) ke pengguna
- Pantau dan hapus feedback pengguna
- Lihat push token untuk pengujian

## Teknologi

| Bagian | Teknologi |
|---|---|
| Aplikasi | React Native, Expo SDK 57, Expo Router |
| Login dan database | Supabase (Auth, PostgreSQL, Row Level Security) |
| Kirim kabar | Supabase Edge Function, Expo Push, Firebase Cloud Messaging |
| Data tempat | OpenStreetMap (Nominatim) |
| Fitur perangkat | Expo Location, Battery, Notifications |

## Struktur Folder

```
app/        Halaman aplikasi (Expo Router)
context/    Status login dan role
lib/        Akses Supabase, favorit, notifikasi, feedback
services/   Fungsi bantu (buka peta)
assets/     Ikon dan gambar
```

## Cara Menjalankan

### Persiapan
- Node.js (versi LTS)
- HP Android
- Project Supabase
- Akun Expo (untuk build APK)

### Langkah

1. Clone dan pasang paket:

   ```bash
   git clone https://github.com/rosyanafitri/StudySpot.git
   cd StudySpot
   npm install
   ```

2. Buat file `.env` di folder utama:

   ```
   EXPO_PUBLIC_SUPABASE_URL=isi_url_project_supabase
   EXPO_PUBLIC_SUPABASE_ANON_KEY=isi_anon_key
   ```

3. Buat development build, lalu pasang APK-nya di HP:

   ```bash
   npx eas-cli@latest build --profile development --platform android
   ```

4. Jalankan server, lalu buka aplikasi di HP (satu jaringan WiFi dengan laptop):

   ```bash
   npx expo start --dev-client
   ```

## Database

| Tabel | Isi |
|---|---|
| `user_roles` | Role akun: `user` atau `creator` |
| `recommended_places` | Tempat rekomendasi dari creator |
| `saved_places` | Tempat favorit pengguna |
| `feedbacks` | Feedback pengguna |
| `push_tokens` | Token HP untuk notifikasi |

Edge Function `kirim-kabar` mengirim notifikasi dan hanya bisa dipakai oleh creator.

Akun baru otomatis menjadi `user`. Untuk menjadikannya creator, ubah kolom `role` di tabel `user_roles` lewat dashboard Supabase.

Catatan: skrip SQL dan kode Edge Function belum disimpan di repository ini.

## Keterbatasan
- Baru dibuild dan diuji di Android
- Notifikasi tidak berjalan di web
- Pencarian tempat membutuhkan internet, dan data OpenStreetMap tidak selalu lengkap

## Pengembangan Selanjutnya
- Foto tempat rekomendasi
- Lupa password
- Riwayat kabar
- Penyempurnaan tampilan

## Lisensi
Lihat file [LICENSE](LICENSE).