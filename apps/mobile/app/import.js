// "/import": runs importChat on the files the share watcher left in
// pendingImport, shows progress, then opens the new chat.
// Shown as a modal; it can't be swiped or backed out of while it runs, since
// leaving mid-import would leave a half-written chat.
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { importChat, ImportError } from '../src/import/importChat.js';
import { nativeFs, nativeUnzip, removeCachedCopies } from '../src/import/nativeFs.js';
import { takePendingImport } from '../src/import/pendingImport.js';
import { useTheme } from '../src/theme/ThemeProvider.js';

const PHASE_LABEL = {
  copy: 'Copying files…',
  unzip: 'Unzipping…',
  parse: 'Reading messages…',
  save: 'Saving messages…',
  done: 'Done',
};

function errorMessage(err) {
  if (err instanceof ImportError) {
    if (err.code === 'NO_MESSAGES') return "This file doesn't look like a WhatsApp chat export.";
    if (err.code === 'NO_CHAT_TEXT') return 'No chat text found in this zip.';
  }
  return `Import failed: ${err?.message ?? String(err)}`;
}

export default function ImportScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors, primary } = useTheme();
  const [progress, setProgress] = useState({ phase: 'copy', done: 0, total: 1 });
  const [error, setError] = useState(null);
  const running = error === null;
  // In development, React mounts effects twice on purpose (Strict Mode) to
  // catch side effects. A ref survives that, so the import starts only once.
  const started = useRef(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const files = takePendingImport();
    if (!files) { close(); return; }

    importChat({ db, files, fs: nativeFs, unzip: nativeUnzip, onProgress: setProgress })
      .then(({ chatId }) => router.replace(`/chat/${chatId}`))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => removeCachedCopies(files));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Android's back button: ignored while running (returning true = handled).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => running);
    return () => sub.remove();
  }, [running]);

  const fraction = progress.total > 0 ? Math.min(1, progress.done / progress.total) : 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgMain }]}>
      <Stack.Screen options={{ headerBackVisible: !running }} />
      {running ? (
        <>
          <Text style={[styles.phase, { color: colors.textPrimary }]}>
            {PHASE_LABEL[progress.phase] ?? 'Working…'}
          </Text>
          <View style={[styles.track, { backgroundColor: colors.bgInput }]}>
            <View style={[styles.fill, { backgroundColor: primary, width: `${fraction * 100}%` }]} />
          </View>
          {progress.phase === 'save' && (
            <Text style={[styles.detail, { color: colors.textSecondary }]}>
              {progress.done.toLocaleString()} / {progress.total.toLocaleString()}
            </Text>
          )}
        </>
      ) : (
        <>
          <Text style={[styles.error, { color: colors.textPrimary }]}>{error}</Text>
          <Pressable
            onPress={close}
            style={({ pressed }) => [styles.button, { backgroundColor: primary, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={styles.buttonText}>Close</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  phase: { fontSize: 18, fontWeight: '600' },
  track: { width: '100%', height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%' },
  detail: { fontSize: 13 },
  error: { fontSize: 16, textAlign: 'center' },
  button: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
