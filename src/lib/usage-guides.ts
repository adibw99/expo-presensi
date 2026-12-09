import type { GalleryIconName } from '@/components/gallery-artwork';
import type { IconName } from '@/components/ppnpn-ui';

type GuideTarget = {
  label: string;
  icon: IconName;
  detail?: string;
  badge?: 'Dapat dikonfirmasi' | 'Menunggu persetujuan';
  fields?: readonly { label: string; value: string }[];
};

export type GuideStep = {
  screen: 'Beranda' | 'Presensi' | 'Pengajuan' | 'Ajukan cuti atau izin' | 'Ajukan konfirmasi';
  title: string;
  instructions: string;
  target: GuideTarget;
  examplePunch?: { start: string; end?: string };
};

export type UsageGuide = {
  id: string;
  title: string;
  description: string;
  illustration: GalleryIconName;
  steps: readonly GuideStep[];
};

export const usageGuides: readonly UsageGuide[] = [
  {
    id: 'presensi',
    title: 'Presensi masuk dan pulang',
    description: 'Pelajari cara mencatat jam masuk dan pulang sesuai shift Anda.',
    illustration: 'camera',
    steps: [
      {
        screen: 'Beranda',
        title: 'Buka Presensi',
        instructions: 'Ketuk Presensi masuk di Beranda. Anda juga bisa membuka halaman Presensi dari navigasi bawah.',
        target: { label: 'Presensi masuk', icon: 'arrow-forward-outline' },
      },
      {
        screen: 'Presensi',
        title: 'Periksa shift dan lokasi',
        instructions: 'Pilih shift jika ada beberapa pilihan. Izinkan akses lokasi, lalu cek alamat dan jarak ke kantor, terutama saat WFO.',
        target: { label: 'Lokasi perangkat', icon: 'locate-outline', detail: 'Area Perkantoran Bandara Kuala Namu (33 m dari kantor)' },
      },
      {
        screen: 'Presensi',
        title: 'Ambil foto jika diwajibkan',
        instructions: 'Ketuk tombol foto, izinkan kamera, lalu arahkan wajah ke kamera. Ambil ulang jika foto kurang jelas.',
        target: { label: 'Ambil foto wajib', icon: 'camera-outline' },
      },
      {
        screen: 'Presensi',
        title: 'Catat jam masuk',
        instructions: 'Setelah lokasi dan foto siap, ketuk Presensi masuk. Tunggu hingga jam masuk tercatat.',
        target: { label: 'Presensi masuk', icon: 'log-in-outline' },
      },
      {
        screen: 'Presensi',
        title: 'Catat jam pulang',
        instructions: 'Saat jam pulang shift tiba, buka kembali Presensi. Periksa lokasi, ambil foto jika diwajibkan, lalu ketuk Presensi pulang.',
        target: { label: 'Presensi pulang', icon: 'log-out-outline' },
        examplePunch: { start: '07:29' },
      },
    ],
  },
  {
    id: 'cuti',
    title: 'Pengajuan cuti',
    description: 'Ajukan cuti dan pantau keputusan UPSDM dari riwayat pengajuan.',
    illustration: 'folder',
    steps: [
      {
        screen: 'Beranda',
        title: 'Buka Pengajuan cuti',
        instructions: 'Pilih Pengajuan cuti di layanan pegawai, atau buka tab Cuti dan izin dari menu Pengajuan.',
        target: { label: 'Pengajuan cuti', icon: 'documents-outline', detail: 'Cuti, sakit, dan izin' },
      },
      {
        screen: 'Pengajuan',
        title: 'Buat pengajuan baru',
        instructions: 'Di tab Cuti dan izin, ketuk Buat pengajuan untuk membuka formulir.',
        target: { label: 'Buat pengajuan', icon: 'add-outline' },
      },
      {
        screen: 'Ajukan cuti atau izin',
        title: 'Isi formulir dan lampirkan bukti',
        instructions: 'Pilih Cuti dan isi tanggal mulai, tanggal selesai jika lebih dari satu hari, serta alasan. Lampirkan bukti PDF, JPG, atau PNG maksimal 5 MB.',
        target: {
          label: 'Formulir cuti', icon: 'create-outline',
          fields: [{ label: 'Jenis pengajuan', value: 'Cuti' }, { label: 'Tanggal mulai', value: '2026-12-14' },
            { label: 'Alasan', value: 'Keperluan keluarga' }, { label: 'Bukti pengajuan', value: 'bukti-cuti.pdf' }],
        },
      },
      {
        screen: 'Ajukan cuti atau izin',
        title: 'Periksa dan kirim',
        instructions: 'Periksa tanggal, alasan, dan bukti. Ketuk Kirim pengajuan agar hasilnya ditinjau UPSDM.',
        target: { label: 'Kirim pengajuan', icon: 'send-outline' },
      },
      {
        screen: 'Pengajuan',
        title: 'Pantau status cuti',
        instructions: 'Kembali ke tab Cuti dan izin. Riwayat pengajuan menampilkan status dan catatan dari UPSDM.',
        target: { label: 'Riwayat pengajuan', icon: 'time-outline', detail: 'Cuti', badge: 'Menunggu persetujuan' },
      },
    ],
  },
  {
    id: 'konfirmasi',
    title: 'Konfirmasi presensi',
    description: 'Ajukan izin TL, PSW, tidak masuk kerja, atau laporkan lupa absen.',
    illustration: 'confirmation',
    steps: [
      {
        screen: 'Beranda',
        title: 'Buka Konfirmasi presensi',
        instructions: 'Ketuk Konfirmasi presensi di Beranda, atau pilih tab Konfirmasi presensi dari menu Pengajuan.',
        target: { label: 'Konfirmasi presensi', icon: 'clipboard-outline', detail: 'Izin atau lupa absen' },
      },
      {
        screen: 'Pengajuan',
        title: 'Pilih tanggal presensi',
        instructions: 'Pilih bulan, lalu buka tanggal yang berstatus Dapat dikonfirmasi. Perhatikan batas waktu pengajuan yang tertera di halaman.',
        target: { label: 'Rab, 9 Des 2026', icon: 'calendar-outline', badge: 'Dapat dikonfirmasi' },
      },
      {
        screen: 'Pengajuan',
        title: 'Buka formulir konfirmasi',
        instructions: 'Pada tanggal yang sudah dibuka, periksa jam masuk dan pulang, lalu ketuk Ajukan konfirmasi.',
        target: { label: 'Ajukan konfirmasi', icon: 'clipboard-outline' },
        examplePunch: { start: '07:29' },
      },
      {
        screen: 'Ajukan konfirmasi',
        title: 'Isi jenis, alasan, dan bukti',
        instructions: 'Pilih Izin TL/PSW/Tidak Masuk Kerja atau Lupa absen. Isi jam yang perlu dikonfirmasi jika ada, jelaskan alasannya, lalu lampirkan bukti maksimal 5 MB.',
        target: {
          label: 'Formulir konfirmasi', icon: 'create-outline',
          fields: [{ label: 'Jenis pengajuan', value: 'Lupa absen' }, { label: 'Jam pulang (opsional)', value: '17:00' },
            { label: 'Alasan', value: 'Lupa mencatat presensi pulang' }, { label: 'Bukti pengajuan', value: 'bukti-presensi.jpg' }],
        },
      },
      {
        screen: 'Ajukan konfirmasi',
        title: 'Kirim konfirmasi',
        instructions: 'Pastikan informasi sudah benar. Ketuk Kirim konfirmasi untuk mengirim pengajuan ke UPSDM.',
        target: { label: 'Kirim konfirmasi', icon: 'send-outline' },
      },
      {
        screen: 'Pengajuan',
        title: 'Lihat keputusan UPSDM',
        instructions: 'Buka kembali tanggal tersebut di tab Konfirmasi presensi. Periksa status menunggu, disetujui, atau ditolak dan baca catatan jika tersedia.',
        target: { label: 'Rab, 9 Des 2026', icon: 'calendar-outline', detail: 'Lupa absen', badge: 'Menunggu persetujuan' },
      },
    ],
  },
];
