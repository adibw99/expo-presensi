import { useRef, useState } from 'react';
import { Text } from 'react-native';

import { Button, Card, Field, Notice, Screen, useUi } from '@/components/ppnpn-ui';
import { errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function ChangePasswordScreen() {
  const { s } = useUi();
  const { api } = useSession();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function save() {
    if (saving.current) return;
    setSuccess('');
    if (!current) { setError('Masukkan kata sandi saat ini.'); return; }
    const length = Array.from(password).length;
    if (length < 8 || password.includes('\0') || new TextEncoder().encode(password).length > 72) {
      setError('Gunakan minimal 8 karakter dan maksimal 72 byte untuk kata sandi baru.');
      return;
    }
    if (password !== confirmation) { setError('Konfirmasi kata sandi baru belum sama.'); return; }

    saving.current = true;
    setError('');
    setBusy(true);
    try {
      const result = await api<{ message?: string }>('/me/password', { method: 'PATCH', body: {
        current_password: current, password, password_confirmation: confirmation,
      } });
      setCurrent('');
      setPassword('');
      setConfirmation('');
      setSuccess(result.message || 'Kata sandi berhasil diubah.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <Screen title="Ubah kata sandi" backTo="/akun">
    <Card>
      <Text style={s.body}>Gunakan minimal 8 karakter untuk kata sandi baru.</Text>
      <Field label="Kata sandi saat ini" value={current} onChangeText={setCurrent} autoComplete="current-password" secureTextEntry editable={!busy} />
      <Field label="Kata sandi baru" value={password} onChangeText={setPassword} autoComplete="new-password" secureTextEntry editable={!busy} />
      <Field label="Konfirmasi kata sandi baru" value={confirmation} onChangeText={setConfirmation} autoComplete="new-password" secureTextEntry editable={!busy} onSubmitEditing={() => void save()} />
      {error ? <Notice tone="red">{error}</Notice> : null}
      {success ? <Notice tone="green">{success}</Notice> : null}
      <Button label="Simpan kata sandi" icon="checkmark-outline" busy={busy} onPress={() => void save()} />
    </Card>
  </Screen>;
}
