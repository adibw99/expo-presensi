import { getDocumentAsync } from 'expo-document-picker';
import { File as LocalFile } from 'expo-file-system';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, Field, Notice, QueryStatus, Screen, useUi } from '@/components/ppnpn-ui';
import { useApiQuery } from '@/hooks/use-api-query';
import { appendUpload, type EmployeeProfile, type Envelope, errorMessage, type Upload } from '@/lib/api';
import { compressPhotoAsJpeg } from '@/lib/photo-compression';
import { useSession } from '@/lib/session';

type ProfileValues = { name: string; email: string; nik: string; address: string };
type ProfilePhoto = Upload & { bytes: number };

const maxProfilePhotoBytes = 200 * 1024;
const photoFormats = [
  { type: 'image/jpeg', extensions: ['jpg', 'jpeg'] },
  { type: 'image/png', extensions: ['png'] },
  { type: 'image/webp', extensions: ['webp'] },
];
const photoTypes = photoFormats.map(({ type }) => type);

function releasePreview(uri?: string) {
  if (Platform.OS === 'web' && uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
}

export default function ProfileScreen() {
  const query = useApiQuery<Envelope<EmployeeProfile>>('/me');
  const profile = query.data?.data;
  return <Screen title="Profil pegawai" backTo="/akun">
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(profile)} retry={query.refresh} />
    {profile && <ProfileDetails key={profile.id} profile={profile} saved={(data) => query.updateData(() => data)} />}
  </Screen>;
}

function ProfileDetails({ profile, saved }: { profile: EmployeeProfile; saved: (data: Envelope<EmployeeProfile>) => void }) {
  const { s } = useUi();
  const { api } = useSession();
  const [draft, setDraft] = useState<ProfileValues>();
  const [photo, setPhoto] = useState<ProfilePhoto>();
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const pickerRequest = useRef(0);
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const stored = { name: profile.name, email: profile.email, nik: profile.nik ?? '', address: profile.address ?? '' };
  const changesEmail = Boolean(draft && draft.email.trim() !== stored.email);

  const previewUri = photo?.uri;
  useEffect(() => () => releasePreview(previewUri), [previewUri]);
  useEffect(() => () => { pickerRequest.current += 1; }, []);

  async function choosePhoto() {
    if (draft || saving.current || pickingPhoto) return;
    const request = ++pickerRequest.current;
    if (Platform.OS !== 'web') setPickingPhoto(true);
    setError('');
    setSuccess('');
    let unusedUri: string | undefined;
    try {
      const result = await getDocumentAsync({ type: photoTypes, copyToCacheDirectory: true, base64: false });
      if (result.canceled || !result.assets.length) return;
      const asset = result.assets[0];
      unusedUri = asset.uri;
      if (pickerRequest.current !== request) return;

      const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
      const format = photoFormats.find(({ type }) => type === asset.mimeType?.toLowerCase())
        ?? photoFormats.find(({ extensions }) => extensions.includes(extension));
      if (!format) throw new Error('Pilih foto berformat JPG, PNG, atau WebP.');
      const bytes = asset.file?.size ?? asset.size ?? (Platform.OS === 'web' ? 0 : new LocalFile(asset.uri).size);
      if (!bytes) throw new Error('Foto tidak dapat dibaca. Pilih foto lain.');

      let prepared: ProfilePhoto | undefined = {
        uri: asset.uri, name: `foto-profil.${format.extensions[0]}`, type: format.type, file: asset.file, bytes,
      };
      if (bytes > maxProfilePhotoBytes) {
        setPickingPhoto(true);
        prepared = await compressPhotoAsJpeg(asset.uri, 'foto-profil.jpg', maxProfilePhotoBytes).catch(() => undefined);
        if (!prepared) throw new Error('Foto belum dapat dikompres hingga 200 KB. Pilih foto lain.');
        releasePreview(unusedUri);
        unusedUri = prepared.uri;
      }
      if (pickerRequest.current !== request) return;

      setPhoto(prepared);
      unusedUri = undefined;
    } catch (failure) {
      if (pickerRequest.current === request) setError(errorMessage(failure));
    } finally {
      releasePreview(unusedUri);
      if (pickerRequest.current === request) setPickingPhoto(false);
    }
  }

  function cancelPhoto() {
    pickerRequest.current += 1;
    setPhoto(undefined);
    setError('');
  }

  async function savePhoto() {
    if (!photo || saving.current) return;
    pickerRequest.current += 1;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const body = new FormData();
      appendUpload(body, 'photo', photo);
      const result = await api<Envelope<EmployeeProfile>>('/me/photo', { method: 'POST', body });
      saved(result);
      setPhoto(undefined);
      setSuccess('Foto profil berhasil diperbarui.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function edit(field: keyof ProfileValues, value: string) {
    setDraft((previous) => previous && { ...previous, [field]: value });
    if (field === 'email' && value.trim() === stored.email) setCurrentPassword('');
  }

  function closeEditor() {
    setDraft(undefined);
    setCurrentPassword('');
    setError('');
  }

  async function save() {
    if (!draft || saving.current) return;
    const values = { name: draft.name.trim(), email: draft.email.trim(), nik: draft.nik.trim(), address: draft.address.trim() };
    if (!values.name || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(values.email)) {
      setError('Isi nama dan alamat email yang valid.');
      return;
    }
    if (values.nik && !/^\d{16}$/.test(values.nik)) {
      setError('NIK harus terdiri dari 16 digit.');
      return;
    }
    if (changesEmail && !currentPassword) {
      setError('Masukkan kata sandi saat ini untuk mengganti email.');
      return;
    }

    const body: Record<string, string | null> = {};
    if (stored.name !== values.name) body.name = values.name;
    if (stored.nik !== values.nik) body.nik = values.nik || null;
    if (stored.address !== values.address) body.address = values.address || null;
    if (changesEmail) {
      body.email = values.email;
      body.current_password = currentPassword;
    }
    if (!Object.keys(body).length) {
      closeEditor();
      return;
    }

    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await api<Envelope<EmployeeProfile>>('/me', { method: 'PATCH', body });
      saved(result);
      closeEditor();
      setSuccess('Profil berhasil diperbarui.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <>
    <Card>
      <View style={s.row}>
        {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} contentFit="cover" cachePolicy="none"
          accessibilityLabel="Pratinjau foto profil" /> : <Avatar name={profile.name} url={profile.avatar_url} size={58} />}
        <View style={s.flex}>
          <Text style={s.section}>{profile.name}</Text>
          <Text style={s.body}>{photo ? `Pratinjau foto profil · ${Math.ceil(photo.bytes / 1024)} KB` : 'Pegawai PPNPN'}</Text>
        </View>
      </View>
      {!draft && <Button label={photo ? 'Pilih foto lain' : 'Ubah foto'} icon="camera-outline" variant="outline"
        busy={pickingPhoto} disabled={busy} onPress={() => void choosePhoto()} />}
      {photo && <View style={s.row}>
        <View style={s.flex}><Button label="Batal" variant="outline" disabled={busy || pickingPhoto} onPress={cancelPhoto} /></View>
        <View style={s.flex}><Button label="Simpan foto" busy={busy} disabled={pickingPhoto} onPress={() => void savePhoto()} /></View>
      </View>}
      {!draft && error ? <Notice tone="red">{error}</Notice> : null}
      {draft ? <>
        <Field label="Nama lengkap" value={draft.name} onChangeText={(value) => edit('name', value)} autoComplete="name" maxLength={255} editable={!busy} />
        <Field label="Alamat email" value={draft.email} onChangeText={(value) => edit('email', value)} autoComplete="email" autoCapitalize="none" keyboardType="email-address" maxLength={255} editable={!busy} />
        <Field label="NIK (opsional)" value={draft.nik} onChangeText={(value) => edit('nik', value)} keyboardType="number-pad" editable={!busy} />
        <Field label="Alamat (opsional)" value={draft.address} onChangeText={(value) => edit('address', value)} maxLength={1000} multiline editable={!busy} />
        {changesEmail && <Field label="Kata sandi saat ini" value={currentPassword} onChangeText={setCurrentPassword} autoComplete="current-password" secureTextEntry editable={!busy} />}
        {error ? <Notice tone="red">{error}</Notice> : null}
        <Button label="Simpan perubahan" icon="checkmark-outline" busy={busy} onPress={() => void save()} />
        <Button label="Batal" variant="outline" disabled={busy} onPress={closeEditor} />
      </> : <>
        <ProfileValue label="Alamat email" value={stored.email} />
        <ProfileValue label="NIK" value={stored.nik} />
        <ProfileValue label="Alamat" value={stored.address} />
        {success ? <Notice tone="green">{success}</Notice> : null}
        {!photo && <Button label="Ubah data profil" icon="create-outline" disabled={pickingPhoto || busy} onPress={() => {
          pickerRequest.current += 1;
          setError('');
          setSuccess('');
          setDraft(stored);
        }} />}
      </>}
    </Card>
    {!draft && !photo && <Button label="Ubah kata sandi" variant="outline" icon="lock-closed-outline" disabled={pickingPhoto || busy}
      onPress={() => router.push('/ubah-kata-sandi')} />}
  </>;
}

const styles = StyleSheet.create({
  preview: { width: 82, height: 82, borderRadius: 41 },
});

function ProfileValue({ label, value }: { label: string; value: string }) {
  const { s } = useUi();
  return <View style={s.stack}>
    <Text style={s.label}>{label}</Text>
    <Text style={s.body} selectable>{value || 'Belum diisi'}</Text>
  </View>;
}
