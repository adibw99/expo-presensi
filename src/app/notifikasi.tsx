import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { NotificationPermissionCard } from '@/components/notification-permission';
import { Button, Card, Empty, IconButton, Notice, QueryStatus, Screen, Tag, useUi } from '@/components/ppnpn-ui';
import { Pager } from '@/components/records';
import { useApiQuery } from '@/hooks/use-api-query';
import { type AccountNotification, type NotificationPage, errorMessage } from '@/lib/api';
import { clock, dateLabel, timeLabel, today } from '@/lib/format';
import { useSession } from '@/lib/session';
import { createThemeHook } from '@/lib/theme';

const path = '/notifications';
const pageSize = 15;

type Change = { kind: 'read' | 'delete'; item?: AccountNotification };

export default function NotificationsScreen() {
  const { s } = useUi();
  const styles = useStyles();
  const { authorized } = useSession();
  const [page, setPage] = useState(1);
  const query = useApiQuery<NotificationPage>(`${path}?unread_only=0&per_page=${pageSize}&page=${page}`, { refreshOnResume: true });
  const list = query.data;
  const [confirmation, setConfirmation] = useState<Change>();
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const active = useRef<AbortController | null>(null);
  const disabled = query.pending || saving;

  useEffect(() => () => active.current?.abort(), []);

  async function apply(change: Change) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setSaving(true);
    setActionError(undefined);
    const itemPath = change.item ? `${path}/${encodeURIComponent(change.item.id)}` : path;
    try {
      if (change.kind === 'read') {
        await authorized(change.item ? `${itemPath}/read` : `${path}/read-all`, { method: 'PATCH', signal: controller.signal });
      } else {
        await authorized(itemPath, { method: 'DELETE', signal: controller.signal });
      }
      if (controller.signal.aborted) return;

      setConfirmation(undefined);
      const changedAt = new Date().toISOString();
      query.updateData((current) => applyChange(current, change, changedAt));
      const remaining = change.item ? Math.max(0, (list?.total ?? 0) - 1) : 0;
      const nextPage = change.kind === 'delete' ? Math.min(page, Math.max(1, Math.ceil(remaining / pageSize))) : page;
      if (nextPage === page) await query.refresh();
      else setPage(nextPage);
    } catch (failure) {
      if (!controller.signal.aborted) setActionError(errorMessage(failure));
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  function showDelete(item?: AccountNotification) {
    setActionError(undefined);
    setConfirmation({ kind: 'delete', item });
  }

  function closeConfirmation() {
    if (active.current) return;
    setActionError(undefined);
    setConfirmation(undefined);
  }

  return <Screen title="Notifikasi" refresh={saving ? undefined : query.refresh} refreshing={query.pending && Boolean(list)}
    action={<IconButton icon="refresh-outline" label="Perbarui notifikasi" onPress={query.refresh} disabled={disabled} />}>
    <NotificationPermissionCard />
    {list && <Card>
      <Text style={s.title}>{list.unread_count} belum dibaca</Text>
      <View style={s.wrap}>
        <Button label="Tandai semua dibaca" icon="checkmark-done-outline" variant="outline"
          disabled={disabled || list.unread_count === 0} onPress={() => void apply({ kind: 'read' })} />
        <Button label="Hapus semua" icon="trash-outline" variant="danger"
          disabled={disabled || list.total === 0} onPress={() => showDelete()} />
      </View>
    </Card>}
    <QueryStatus pending={query.pending} error={query.error} hasData={Boolean(list)} retry={query.refresh} />
    {actionError && !confirmation ? <Notice tone="red">{actionError}</Notice> : null}
    {list?.total === 0 && <Card><Empty title="Belum ada notifikasi" icon="notifications-outline" /></Card>}
    {list?.data.map((item) => <NotificationCard key={item.id} item={item} disabled={disabled}
      markRead={() => void apply({ kind: 'read', item })} deleteItem={() => showDelete(item)} />)}
    {list && page > list.last_page && <Button label="Kembali ke halaman terakhir" variant="outline"
      disabled={disabled} onPress={() => setPage(list.last_page)} />}
    {list && page <= list.last_page && <Pager current={list.current_page} last={list.last_page} disabled={disabled} setPage={setPage} />}
    <Modal visible={Boolean(confirmation)} transparent animationType="fade" onRequestClose={closeConfirmation}>
      {confirmation && <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Card>
            <Text style={s.title} accessibilityRole="header">
              {confirmation.item ? 'Hapus notifikasi ini?' : 'Hapus semua notifikasi?'}
            </Text>
            {actionError ? <Notice tone="red">{actionError}</Notice> : null}
            <Button label={confirmation.item ? 'Hapus notifikasi' : 'Hapus semua'} icon="trash-outline" variant="danger"
              busy={saving} onPress={() => void apply(confirmation)} />
            <Button label="Batal" variant="outline" disabled={saving} onPress={closeConfirmation} />
          </Card>
        </View>
      </View>}
    </Modal>
  </Screen>;
}

function NotificationCard({ item, disabled, markRead, deleteItem }: {
  item: AccountNotification;
  disabled: boolean;
  markRead: () => void;
  deleteItem: () => void;
}) {
  const { s } = useUi();
  const title = item.title || 'Notifikasi';
  const date = item.created_at ? new Date(item.created_at) : null;

  return <Card>
    <View style={s.spread}>
      <Text style={[s.title, s.flex]}>{title}</Text>
      {!item.read_at && <Tag>Belum dibaca</Tag>}
    </View>
    {item.body ? <Text style={s.body}>{item.body}</Text> : null}
    <View style={s.spread}>
      <View style={s.flex}>
        {date && Number.isFinite(date.getTime()) && <Text style={s.body}>{dateLabel(today(date), 'short')} · {timeLabel(clock(date))} WIB</Text>}
      </View>
      <View style={s.row}>
        {!item.read_at && <IconButton icon="checkmark-outline" label={`Tandai sudah dibaca: ${title}`} disabled={disabled} onPress={markRead} />}
        <IconButton icon="trash-outline" label={`Hapus: ${title}`} disabled={disabled} onPress={deleteItem} />
      </View>
    </View>
  </Card>;
}

function applyChange(list: NotificationPage, { kind, item }: Change, changedAt: string): NotificationPage {
  const unread_count = item ? Math.max(0, list.unread_count - Number(item.read_at === null)) : 0;
  if (kind === 'read') {
    return { ...list, unread_count, data: list.data.map((entry) =>
      entry.read_at || (item && item.id !== entry.id) ? entry : { ...entry, read_at: changedAt }) };
  }

  const total = item ? Math.max(0, list.total - 1) : 0;
  return {
    ...list,
    data: item ? list.data.filter((entry) => entry.id !== item.id) : [],
    unread_count,
    total,
    last_page: Math.max(1, Math.ceil(total / pageSize)),
    has_notifications: total > 0,
  };
}

const useStyles = createThemeHook((colors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 360 },
}));
