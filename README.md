# Presensi PPNPN Bea Cukai Kuala Namu

Aplikasi Expo SDK 58 untuk presensi datang dan pulang, jadwal kerja, rekap presensi, konfirmasi, dan pengajuan cuti, sakit, alasan penting, atau izin. Status pengajuan mengikuti hasil peninjauan UPSDM di backend.

## Jalankan di lingkungan lokal

```sh
npm ci
npx expo start
```

Tekan `w` untuk web atau `a` untuk Android. Masuk dengan akun pegawai yang terdaftar di Laravel.

| Perangkat | Alamat API |
| --- | --- |
| Web di komputer server atau simulator iOS di Mac server | `http://127.0.0.1:8000/api/v1` |
| Emulator Android Studio | `http://10.0.2.2:8000/api/v1` |
| Ponsel di jaringan yang sama | `http://IP-KOMPUTER:8000/api/v1` |

Untuk ponsel, jalankan Laravel dengan `php artisan serve --host=0.0.0.0 --port=8000` dari direktori backend. Salin `.env.example` ke `.env.local`, isi `EXPO_PUBLIC_API_URL` dengan IP LAN komputer, lalu mulai ulang Expo. Biarkan `.env.local` kosong atau tanpa variabel tersebut untuk memakai alamat default emulator dan web.

Development build yang mengakses API HTTP dapat menggunakan `PRESENSI_ALLOW_HTTP=1` saat build. Gunakan alamat HTTPS untuk lingkungan produksi. Browser memerlukan HTTPS atau localhost agar kamera dan GPS tersedia. Agar foto riwayat dapat ditampilkan, Laravel memerlukan `php artisan storage:link`.

## Build APK Android

Isi `EXPO_PUBLIC_API_URL` di environment EAS `production` dengan alamat API yang bisa diakses dari ponsel. Untuk pengujian lewat API HTTP pada jaringan lokal, isi juga `PRESENSI_ALLOW_HTTP=1`.

```sh
npm run build:apk
```

Unduh file `.apk` dari halaman hasil build EAS untuk dipasang di perangkat Android.

## Notifikasi di aplikasi

Lonceng di Beranda mengambil jumlah notifikasi belum dibaca dari API Laravel. Ketuk lonceng untuk melihat, menandai, atau menghapus notifikasi. Daftar dan badge diperbarui ketika layar dibuka, aplikasi kembali aktif, atau pengguna menyegarkan layar. Ketuk **Izinkan notifikasi di HP** untuk menerima pemberitahuan lokal ketika Beranda mendeteksi notifikasi baru saat aplikasi aktif.

## Pemeriksaan wajah saat presensi

Pada APK Android, pemeriksaan berjalan setelah selfie diambil jika Laravel mengaktifkan verifikasi wajah untuk pegawai. Aplikasi mengambil foto registrasi berstatus disetujui lewat API dengan token sesi, lalu membandingkannya dengan selfie di perangkat. Foto registrasi dan embedding digunakan di memori selama pemeriksaan. Laravel menentukan hasil resmi presensi, termasuk percobaan ulang dan antrean UPSDM.

APK memuat model [MobileFaceNet dari Qualcomm AI Hub](https://huggingface.co/qualcomm/MobileFaceNet), rilis TFLite float `v0.67.0`, dengan lisensi Apache 2.0. Model dan lisensinya ada di `modules/presensi-face-match/android/src/main/assets/`. Jalankan build APK baru untuk memuat modul native. Expo Go, web, dan iOS memakai alur pemeriksaan dari Laravel.

## Foto manual saat kendala presensi

Dari halaman masuk, ketuk **Kendala presensi? Ambil foto**. Aplikasi menampilkan hasil kamera dengan tanggal dan jam WIB, koordinat GPS, serta alamat jika tersedia. **Simpan foto** menghasilkan JPEG dengan keterangan tercetak pada gambar. Hasilnya masuk ke galeri ponsel atau unduhan browser dan dapat dilampirkan saat mengajukan konfirmasi presensi.

## Pemeriksaan

```sh
npx expo lint
npx tsc --noEmit
```

## Ilustrasi dan ikon vektor

Ilustrasi layar masuk dan dasbor serta ikon layanan dan navigasi diadaptasi dari [galeri ManyPixels](https://www.manypixels.co/gallery). Sumber setiap SVG dicatat di file aslinya di `assets/illustrations/`.
