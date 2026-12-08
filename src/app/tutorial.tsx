import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, IconTile, Notice, Screen, Tag, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';

const guides = {
  presensi: {
    title: 'Presensi masuk dan pulang', icon: 'camera-outline',
    steps: [
      { screen: 'Beranda', title: 'Buka menu Presensi', instructions: 'Ketuk Presensi di navigasi bawah atau tombol presensi pada Beranda.', action: 'Presensi', sample: 'Menu bawah aplikasi' },
      { screen: 'Presensi', title: 'Periksa lokasi perangkat', instructions: 'Izinkan lokasi saat diminta. Cek alamat dan jarak ke kantor terutama saat jadwal WFO.', action: 'Perbarui lokasi', sample: 'Lokasi perangkat · 33 m dari kantor' },
      { screen: 'Presensi', title: 'Ambil foto jika diwajibkan', instructions: 'Izinkan kamera, arahkan wajah ke kamera, lalu ambil foto. Ikuti petunjuk jika perlu foto ulang.', action: 'Ambil foto wajib', sample: 'Lokasi perangkat · Di dalam area' },
      { screen: 'Presensi', title: 'Catat waktu masuk', instructions: 'Periksa foto dan lokasi, lalu ketuk Presensi masuk. Tunggu sampai status muncul di layar.', action: 'Presensi masuk', sample: 'Foto presensi siap · Lokasi tersedia' },
      { screen: 'Presensi', title: 'Catat waktu pulang', instructions: 'Pada waktu pulang, buka kembali Presensi dan ikuti pemeriksaan foto serta lokasi sesuai jadwal.', action: 'Presensi pulang', sample: 'Masuk tercatat · 07.30 WIB' },
    ],
  },
  cuti: {
    title: 'Pengajuan cuti', icon: 'documents-outline',
    steps: [
      { screen: 'Beranda', title: 'Buka menu Pengajuan', instructions: 'Ketuk Pengajuan di navigasi bawah, kemudian pilih Cuti dan izin.', action: 'Pengajuan', sample: 'Menu bawah aplikasi' },
      { screen: 'Pengajuan', title: 'Buat pengajuan baru', instructions: 'Ketuk Buat pengajuan untuk membuka formulir cuti dan izin.', action: 'Buat pengajuan', sample: 'Tab Cuti dan izin' },
      { screen: 'Formulir pengajuan', title: 'Isi formulir cuti', instructions: 'Pilih jenis Cuti, isi tanggal dan alasan, lalu tambahkan dokumen jika diperlukan.', action: 'Isi contoh pengajuan', sample: 'Jenis pengajuan · Tanggal · Alasan · Lampiran' },
      { screen: 'Formulir pengajuan', title: 'Periksa dan kirim', instructions: 'Pastikan tanggal dan alasan sudah benar sebelum mengirim pengajuan.', action: 'Kirim pengajuan', sample: 'Cuti · 1 hari · Data contoh sudah diisi' },
      { screen: 'Pengajuan', title: 'Lihat status pengajuan', instructions: 'Buka Riwayat pengajuan untuk melihat apakah cuti masih ditinjau, disetujui, atau ditolak.', action: 'Riwayat pengajuan', sample: 'Cuti · Menunggu persetujuan' },
    ],
  },
} as const;

type Guide = keyof typeof guides;

export default function TutorialScreen() {
  const { s } = useUi();
  const styles = useStyles();
  const [selected, setSelected] = useState<Guide>();
  const [index, setIndex] = useState(0);
  const guide = selected ? guides[selected] : undefined;
  const step = guide?.steps[index];

  function choose(value?: Guide) { setIndex(0); setSelected(value); }
  function advance() { setIndex(index + 1); }

  return <Screen title="Panduan penggunaan" backTo="/akun">
    {!guide ? <>
      <Text style={s.body}>Pilih panduan dan ketuk tombol yang disorot untuk berlatih.</Text>
      <Card><Button label={guides.presensi.title} icon={guides.presensi.icon} onPress={() => choose('presensi')} />
        <Button label={guides.cuti.title} icon={guides.cuti.icon} variant="outline" onPress={() => choose('cuti')} /></Card>
    </> : step ? <>
      <View style={s.spread}><Text style={[s.title, s.flex]}>{guide.title}</Text><Tag tone="blue">{`${index + 1} dari ${guide.steps.length}`}</Tag></View>
      <Card>
        <Text style={s.section} accessibilityRole="header" accessibilityLiveRegion="polite">{step.title}</Text>
        <Text style={s.body}>{step.instructions}</Text>
      </Card>
      <Card>
        <View style={s.row}><IconTile name={guide.icon} tone="blue" /><View style={s.flex}><Text style={s.title}>{step.screen}</Text><Text style={s.body}>{step.sample}</Text></View></View>
        <View style={styles.highlight}><Button label={step.action} variant="gold" onPress={advance} /></View>
      </Card>
      <Notice>Mode demo. Data latihan tidak dikirim ke kantor.</Notice>
      <Button label={index + 1 === guide.steps.length ? 'Selesai' : 'Lanjutkan'} icon="arrow-forward-outline" onPress={advance} />
      <View style={s.row}>
        {index > 0 && <View style={s.flex}><Button label="Sebelumnya" variant="outline" onPress={() => setIndex(index - 1)} /></View>}
        <View style={s.flex}><Button label="Lewati" variant="outline" onPress={() => choose()} /></View>
      </View>
    </> : <Card>
      <Notice tone="green">Panduan {guide.title.toLowerCase()} selesai.</Notice>
      <Button label="Kembali ke panduan" onPress={() => choose()} />
    </Card>}
  </Screen>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  highlight: { padding: 4, backgroundColor: colors.cream, borderColor: colors.gold, borderWidth: 2, borderRadius: 16 },
}));
