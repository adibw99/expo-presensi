import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Avatar, Button, Card, Field, Notice, QueryStatus, Screen, useUi } from '@/components/ppnpn-ui';
import { useApiQuery } from '@/hooks/use-api-query';
import { type EmployeeProfile, type Envelope, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

type ProfileValues = { name: string; email: string; nik: string; address: string };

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
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const stored = { name: profile.name, email: profile.email, nik: profile.nik ?? '', address: profile.address ?? '' };
  const changesEmail = Boolean(draft && draft.email.trim() !== stored.email);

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
        <Avatar name={profile.name} url={profile.avatar_url} size={58} />
        <View style={s.flex}><Text style={s.section}>{profile.name}</Text><Text style={s.body}>Pegawai PPNPN</Text></View>
      </View>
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
        <Button label="Ubah data profil" icon="create-outline" onPress={() => { setSuccess(''); setDraft(stored); }} />
      </>}
    </Card>
    {!draft && <Button label="Ubah kata sandi" variant="outline" icon="lock-closed-outline" onPress={() => router.push('/ubah-kata-sandi')} />}
  </>;
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  const { s } = useUi();
  return <View style={s.stack}>
    <Text style={s.label}>{label}</Text>
    <Text style={s.body} selectable>{value || 'Belum diisi'}</Text>
  </View>;
}
