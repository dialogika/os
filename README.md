# Dialogika OS

Ruang kerja internal untuk `os.dialogika.co`. Aplikasi Next.js ini menggunakan Firebase Authentication dan Firestore dari proyek Dialogika. Fase fondasi menyediakan login, ringkasan akun, notifikasi pribadi, daftar rekan yang aktif di OS, pencarian halaman, dan tema terang atau gelap.

## Menjalankan secara lokal

Gunakan Node.js 22.13 atau lebih baru pada seri 22 dan npm. Instalasi mengambil dependensi dari registry npm. Build juga mengunduh Poppins melalui `next/font/google`.

```sh
cp .env.example .env.local
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

Buka `http://localhost:3000`. Isi nilai `NEXT_PUBLIC_FIREBASE_*` dengan konfigurasi aplikasi web dari Firebase Console. Tetapkan `FIREBASE_ADMIN_PROJECT_ID` ke ID proyek yang sama. Untuk pengembangan terisolasi, gunakan proyek Firebase pengujian dengan Email/Password diaktifkan. Simpan lockfile yang dihasilkan instalasi pertama. Instalasi berikutnya dan CI dapat memakai `npm ci`.

Untuk Admin SDK lokal, gunakan Application Default Credentials (ADC) milik pengembang yang memiliki izin proyek pengujian, atau isi pasangan `FIREBASE_ADMIN_CLIENT_EMAIL` dan `FIREBASE_ADMIN_PRIVATE_KEY` dari service account proyek tersebut. Private key menerima newline asli maupun literal `\n`. App Hosting menggunakan identitas runtime melalui ADC. Berikan izin yang diperlukan untuk membaca identitas Firebase Auth dan mengakses dokumen Firestore.

## Identitas dan akses

Semua rute API memverifikasi Firebase ID token serta status pencabutannya di server. Setiap permintaan memuat profil `users/{uid}` dan menilai ulang akses. Browser mengirim token melalui header Authorization. Menu dan tampilan mengikuti sesi yang dikembalikan server.

| Identitas | Akses fondasi |
| --- | --- |
| Claim `owner` atau `admin` | Akses pemilik |
| Email terverifikasi dari token yang cocok dengan `OWNER_EMAILS` | Akses pemilik, termasuk ketika profil belum terbentuk |
| Claim `staff` dengan profil dan divisi yang dikenali | Profil, ringkasan, anggota aktif, dan notifikasi sendiri |
| Claim `mentor` dengan profil | Profil, ringkasan pribadi, dan notifikasi sendiri |
| Claim `member`, peran tidak dikenal, atau staf tanpa divisi yang dikenali | Akses ditolak |

Nama divisi staf diambil dari `employment.department`, kemudian `department` dan `division`. Nama tampilan mendukung `fullName`, `name`, dan `displayName`. Kebijakan awal menyertakan Closing sebagai editor produk, promo, dan leads, Happy sebagai editor jadwal, serta pemilik sebagai editor semua koleksi operasional yang didukung.

Daftar online menampilkan hingga 100 akun staf atau pemilik yang membuka OS dalam tiga menit terakhir. Halaman yang terlihat memperbarui `os_presence/{uid}` setiap 90 detik. Notifikasi mengambil 30 entri terbaru milik pengguna dan menghitung seluruh entri yang belum dibaca. Seluruh pekerjaan ini berjalan terpisah dari pemeriksaan koneksi Mac Mini.

## Kontrak data bersama

Semua mutasi operasional lama melewati `src/lib/firebase/safe-write.ts`. Helper memvalidasi skema kolom, memeriksa divisi, membandingkan revisi dokumen dan menyimpan patch dengan merge. Nilai revisi berbentuk `seconds.nanoseconds` dari Firestore update time. Gunakan null hanya untuk membuat dokumen. Perubahan serta audit tersimpan dalam transaksi yang sama. Audit mencatat aktor, kolom sebelum dan sesudah perubahan, kolom tambahan, serta waktu. Fase fondasi tidak membuka rute HTTP untuk menulis data operasional lama.

Field berbentuk array diganti sebagai satu nilai oleh Firestore. Editor yang mengubah elemen array harus menggabungkan perubahan dengan data elemen asli agar kunci lama tetap utuh. Untuk jadwal, modul operasional wajib memeriksa benturan ruang dan mentor secara atomik sebelum menyimpan slot. Durasi jadwal menggunakan jam.

## Konfigurasi Firestore

Sisipkan isi `firestore.os.rules` di dalam blok `match /databases/{database}/documents` pada aturan yang sudah ada. Fragmen ini mencakup koleksi OS saja. Akses browser langsung ditutup pada fase fondasi. Semua rute saat ini menggunakan Admin SDK dengan pemeriksaan akses aplikasi. Firestore mengizinkan operasi jika salah satu aturan yang cocok mengizinkannya. Periksa aturan wildcard di proyek bersama sebelum mengaktifkan OS.

Tambahkan entri dari `firestore.os.indexes.json` ke daftar indeks yang sudah ada atau buat indeks komposit lewat Firebase Console. Tunggu indeks notifikasi selesai dibuat. Pertahankan indeks dan aturan milik aplikasi lain.

## Firebase App Hosting

1. Siapkan backend App Hosting untuk repositori `dialogika/os` dengan root `/`. Pilih project ID dan akun layanan yang tepat. Pastikan Node 22 tersedia pada runtime.
2. Isi Secret Manager sesuai nama `secret` di `apphosting.yaml`. Beri backend akses ke setiap secret melalui App Hosting. Enam nilai web Firebase harus tersedia saat build. Nilai `os-owner-emails` hanya dibutuhkan saat runtime dan berisi daftar email terverifikasi yang dipisahkan koma.
3. Jalankan tes akses, typecheck, dan build. Uji login pemilik, staf, mentor dan penolakan akun member di proyek pengujian sebelum rollout produksi.
4. Hubungkan domain khusus `os.dialogika.co` di pengaturan backend. Pasang record DNS yang ditampilkan Firebase dan tambahkan domain ke Authorized domains di Firebase Authentication. Pantau status sertifikat TLS dan rollout.
5. Firebase App Hosting memerlukan paket Blaze. Penggunaan di atas kuota gratis dapat menimbulkan biaya. Konfigurasi awal memakai `minInstances: 0`. [Rincian biaya Firebase](https://firebase.google.com/docs/app-hosting/costs)

Untuk pemeriksaan koneksi bridge yang sudah tersedia, isi `MAC_MINI_BRIDGE_URL` dan `BRIDGE_API_SECRET` sebagai konfigurasi server. Server menghubungi endpoint health dengan batas lima detik. Browser menerima status koneksi saja. Konfigurasi Drive, AI, dan WhatsApp di template environment diperuntukkan bagi fase integrasi.

## Status verifikasi

Tes unit bisa berjalan dengan Node tanpa Firebase. Tes mencakup klaim akses, allowlist email terverifikasi, divisi lama, serta diff audit. Typecheck, build Next.js, dan uji integrasi Firebase memerlukan dependensi npm lengkap. Modul operasional, kolaborasi, penjelajah file, AI, dan panel admin merupakan cakupan fase berikutnya.
