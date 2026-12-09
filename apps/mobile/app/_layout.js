// Root layout = the app's persistent shell (like a web app's <App> wrapping
// <Routes>). Every screen file in app/ renders inside this <Stack>.
//
// Providers, outermost first. Each one makes something available to
// everything inside it:
//   ShareIntentProvider     files shared to the app from other apps
//   GestureHandlerRootView  touch handling for gesture-handler (swipes)
//   SQLiteProvider          the open database (useSQLiteContext())
//   ThemeProvider           colors and settings (useTheme())
import { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SQLiteProvider } from 'expo-sqlite';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import { File, Paths } from 'expo-file-system';
import { StatusBar } from 'expo-status-bar';
import { DB_NAME, initDb } from '../src/db/schema.js';
import { deleteStaleImports } from '../src/db/chats.js';
import { nativeFs } from '../src/import/nativeFs.js';
import { setPendingImport } from '../src/import/pendingImport.js';
import { toFileUri } from '../src/import/fileUri.js';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider.js';

// Runs once when the database opens, before any screen renders.
// After the schema, clear out imports the app was killed in the middle of:
// their rows (status 'importing') and their folders. Doing it here, not in a
// screen effect, means it can never race a new import that starts on launch.
async function openDb(db) {
  await initDb(db);
  const dirs = await deleteStaleImports(db);
  for (const dir of dirs) {
    try { await nativeFs.remove(dir); } catch { /* leftover folder, harmless */ }
  }
}

// Turns "a share arrived" into "open the import screen with these files".
// Renders nothing.
function ShareIntentWatcher() {
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent) return;
    let cancelled = false;
    (async () => {
      // expo-share-intent gives 'file://' + a RAW path; names like
      // 'John [Work].zip' must be encoded before expo-file-system sees them.
      let files = (shareIntent.files ?? []).map((f) => ({
        uri: toFileUri(f.path), name: f.fileName, mimeType: f.mimeType,
      }));
      // Some apps share a chat as plain text instead of a file.
      if (files.length === 0 && shareIntent.text) {
        const file = new File(Paths.cache, 'WhatsApp Chat.txt');
        file.create({ overwrite: true });
        await file.write(shareIntent.text);
        files = [{ uri: file.uri, name: file.name, mimeType: 'text/plain' }];
      }
      // Clear it so the same share isn't handled again on the next render.
      resetShareIntent();
      if (cancelled || files.length === 0) return;
      setPendingImport(files);
      router.push('/import');
    })();
    return () => { cancelled = true; };
  }, [hasShareIntent, shareIntent, resetShareIntent, router]);

  return null;
}

// The Stack reads the theme, so it lives inside ThemeProvider.
function ThemedStack() {
  const { colors, mode } = useTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <ShareIntentWatcher />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bgSidebar },
          headerTintColor: colors.textPrimary,
          contentStyle: { backgroundColor: colors.bgMain },
        }}
      >
        <Stack.Screen
          name="import"
          options={{ presentation: 'modal', gestureEnabled: false, title: 'Importing chat' }}
        />
        <Stack.Screen name="chat/[id]/info" options={{ presentation: 'modal', title: 'Chat info' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ShareIntentProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SQLiteProvider databaseName={DB_NAME} onInit={openDb}>
          <ThemeProvider>
            <ThemedStack />
          </ThemeProvider>
        </SQLiteProvider>
      </GestureHandlerRootView>
    </ShareIntentProvider>
  );
}
