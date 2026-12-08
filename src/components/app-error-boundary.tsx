import { Component, type PropsWithChildren, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, useUi } from '@/components/ppnpn-ui';
import { useSession } from '@/lib/session';

type BoundaryProps = PropsWithChildren<{ onError: (error: unknown) => void; fallback: (retry: () => void) => ReactNode }>;

class ErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error: Error) { this.props.onError(error); }

  render() {
    return this.state.failed ? this.props.fallback(() => this.setState({ failed: false })) : this.props.children;
  }
}

export function AppErrorBoundary({ children }: PropsWithChildren) {
  const { recordRenderError } = useSession();
  return <ErrorBoundary onError={recordRenderError} fallback={(retry) => <ErrorScreen retry={retry} />}>{children}</ErrorBoundary>;
}

function ErrorScreen({ retry }: { retry: () => void }) {
  const { colors, s } = useUi();
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.bg }]}>
    <View style={styles.panel}>
      <Card>
        <Text style={s.section} accessibilityRole="header">Terjadi kendala pada aplikasi</Text>
        <Button label="Muat ulang tampilan" icon="refresh-outline" onPress={retry} />
      </Card>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  panel: { width: '100%', maxWidth: 450 },
});
