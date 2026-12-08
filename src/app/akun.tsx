import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, Icon, type IconName, IconTile, Notice, QueryStatus, Screen, Tag, useUi } from '@/components/ppnpn-ui';
import { createThemeHook } from '@/lib/theme';
import { useApiQuery } from '@/hooks/use-api-query';
import { type Employee, type Envelope, errorMessage, type FaceEnrollment } from '@/lib/api';
import { useSession } from '@/lib/session';

const appVersion = Constants.expoConfig?.version;

export default function AccountScreen() {
  const { s } = useUi();
  const styles = useStyles();
  const query = useApiQuery<Envelope<Employee>>('/me');
  const face = useApiQuery<Envelope<FaceEnrollment>>('/face-enrollment');
  const { signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const user = query.data?.data;
  const enrollment = face.data?.data;
  const faceEnabled = !face.pending && !face.error && (enrollment?.enabled === true || typeof enrollment?.can_submit === 'boolean');

  async function logout() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await signOut();
      setConfirm(false);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function closeConfirmation() {
    if (!busy) setConfirm(false);
  }

  return <Screen tabs title="Akun" refresh={() => void Promise.all([query.refresh(), face.refresh()])}
    refreshing={Boolean(user) && (query.pending || face.pending)}>
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(user)} retry={query.refresh} />
    {user && (
      <View style={styles.identity}>
        <View style={s.row}>
          <Avatar name={user.name} url={user.avatar_url} size={62} />
          <View style={[s.flex, s.stack]}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <Tag tone="gold">Pegawai PPNPN</Tag>
          </View>
        </View>
        <View style={styles.identityActions}>
          <IdentityAction title="Profil" icon="person-outline" href="/profil" />
          <IdentityAction title="Kartu" icon="id-card-outline" href="/kartu-pegawai" />
        </View>
      </View>
    )}
    <View style={styles.menuList}>
      {user && <>
        <AccountLink title="Face Recognition" icon="scan-outline" href="/face-recognition" disabled={!faceEnabled} />
        <View style={styles.menu}>
          <IconTile name="camera-outline" tone="blue" />
          <Text style={[s.title, s.flex]}>Foto presensi</Text>
          <Tag tone={user.is_camera_enabled ? 'blue' : 'gray'}>{user.is_camera_enabled ? 'Wajib' : 'Opsional'}</Tag>
        </View>
        <AccountLink title="Ubah kata sandi" icon="lock-closed-outline" href="/ubah-kata-sandi" />
      </>}
      <AccountLink title="Panduan penggunaan" icon="school-outline" href="/tutorial" />
      <AccountLink title="Kebijakan Privasi" icon="shield-checkmark-outline" href="/kebijakan-privasi" />
      <AccountLink title="Pengaturan Privasi" icon="shield-outline" href="/pengaturan-privasi" />
    </View>
    <Button label="Keluar dari akun" icon="log-out-outline" variant="danger"
      onPress={() => { setError(''); setConfirm(true); }} />
    <View style={styles.footer}>
      {appVersion && <Text style={[s.body, styles.footerText]}>Versi {appVersion}</Text>}
      <Text style={[s.body, styles.footerText]}>© 2026 PDAD Bea Cukai Kuala Namu</Text>
    </View>
    <Modal visible={confirm} transparent animationType="fade" onRequestClose={closeConfirmation}>
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Card>
            <Text style={s.title} accessibilityRole="header">Keluar dari akun ini?</Text>
            {error ? <Notice tone="red">{error}</Notice> : null}
            <Button label="Ya, keluar" icon="log-out-outline" variant="danger" busy={busy} onPress={() => void logout()} />
            <Button label="Batal" variant="outline" disabled={busy} onPress={closeConfirmation} />
          </Card>
        </View>
      </View>
    </Modal>
  </Screen>;
}

type AccountDestination = { title: string; icon: IconName; href: Href };

function IdentityAction({ title, icon, href }: AccountDestination) {
  const { colors } = useUi();
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => router.push(href)}
    style={({ pressed }) => [styles.identityAction, pressed && styles.identityActionPressed]}>
    <Icon name={icon} color={colors.onBlueMuted} size={18} />
    <Text style={styles.identityActionText}>{title}</Text>
  </Pressable>;
}

function AccountLink({ title, icon, href, disabled = false }: AccountDestination & { disabled?: boolean }) {
  const { colors, s } = useUi();
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} aria-disabled={disabled} disabled={disabled} onPress={() => router.push(href)}
    style={({ pressed }) => [styles.menu, disabled && styles.menuDisabled, pressed && styles.menuPressed]}>
    <IconTile name={icon} tone={disabled ? 'gray' : 'blue'} />
    <Text style={[s.title, s.flex, disabled && styles.menuTitleDisabled]}>{title}</Text>
    <View style={[styles.menuArrow, disabled && styles.menuArrowDisabled]}>
      <Icon name={disabled ? 'lock-closed-outline' : 'chevron-forward'} color={disabled ? colors.mute : colors.blue} size={16} />
    </View>
  </Pressable>;
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  identity: { backgroundColor: colors.mediumBlue, padding: 18, gap: 16, borderRadius: 22 },
  name: { color: colors.onBlue, fontSize: 20, fontWeight: '800' },
  email: { color: colors.onBlueMuted, fontSize: 14 },
  identityActions: { flexDirection: 'row', gap: 10 },
  identityAction: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 8, paddingVertical: 8, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 7, backgroundColor: colors.blueOverlay,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', borderRadius: 14 },
  identityActionPressed: { backgroundColor: 'rgba(255,255,255,0.19)' },
  identityActionText: { color: colors.onBlue, fontWeight: '700', fontSize: 14, flexShrink: 1 },
  footer: { gap: 2 },
  footerText: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
  backdrop: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 360 },
  menuList: { gap: 8 },
  menu: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 10,
    flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuPressed: { backgroundColor: colors.sky },
  menuDisabled: { backgroundColor: colors.bg },
  menuTitleDisabled: { color: colors.mute },
  menuArrow: { width: 27, height: 27, borderRadius: 14, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  menuArrowDisabled: { backgroundColor: colors.paper },
}));
