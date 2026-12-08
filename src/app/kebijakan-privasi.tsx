import { Text } from 'react-native';

import { Card, Screen, Section, useUi } from '@/components/ppnpn-ui';
import { useSession } from '@/lib/session';

export default function PrivacyScreen() {
  const { s } = useUi();
  const { signedIn } = useSession();
  return <Screen title="Kebijakan Privasi" backTo={signedIn ? '/akun' : '/'}>
    <Card>
      <Text style={s.section} accessibilityRole="header">Penggunaan aplikasi</Text>
      <Text style={s.body}>PPNPN BeKNO adalah aplikasi internal KPPBC TMP B Kuala Namu untuk mengelola data pegawai PPNPN, jadwal kerja, presensi, dan pengajuan. Data digunakan untuk keperluan administrasi dan operasional kantor.</Text>
    </Card>
    <Card>
      <Section title="Data dan kegunaannya" />
      <Text style={s.label}>Identitas dan akun</Text>
      <Text style={s.body}>Nama, email, dan foto profil digunakan untuk mengenali akun dan menampilkan identitas pegawai. NIK dan alamat bersifat opsional untuk administrasi pegawai. Anda dapat mengubah atau mengosongkannya dari menu Profil.</Text>
      <Text style={s.label}>Presensi dan registrasi wajah</Text>
      <Text style={s.body}>Saat presensi, aplikasi menggunakan waktu, lokasi perangkat, jarak ke kantor, dan foto sesuai pengaturan kantor. Foto registrasi yang telah disetujui dapat digunakan untuk mencocokkan wajah saat presensi.</Text>
      <Text style={s.label}>Pengajuan pegawai</Text>
      <Text style={s.body}>Jenis pengajuan, tanggal, alasan, dan lampiran digunakan untuk meninjau cuti, izin, sakit, alasan penting, dan konfirmasi presensi.</Text>
    </Card>
    <Card>
      <Section title="Laporan bug dan crash" />
      <Text style={s.body}>Jika Anda menyetujui pengiriman laporan, sistem kantor menerima identitas akun dari sesi, merek dan model perangkat jika tersedia, versi sistem dan aplikasi, waktu kejadian, posisi pada log JavaScript, serta status respons API yang bermasalah. Admin dan Super Admin dapat mengakses laporan untuk menelusuri gangguan.</Text>
      <Text style={s.body}>Kata sandi, token, NIK, alamat, lokasi, foto, lampiran, dan isi lengkap respons API dikecualikan dari laporan. Anda dapat mengubah persetujuan kapan saja melalui Akun → Pengaturan Privasi.</Text>
    </Card>
    <Card>
      <Section title="Kontak PDAD" />
      <Text style={s.body}>Untuk bantuan aplikasi atau pertanyaan terkait penggunaan data pegawai, hubungi Seksi Pengolahan Data dan Administrasi Dokumen (PDAD) Bea Cukai Kuala Namu melalui kanal internal KPPBC TMP B Kuala Namu.</Text>
    </Card>
  </Screen>;
}
