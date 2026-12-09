// Root layout = the app's persistent shell (like a web app's <App> wrapping
// <Routes>). Every screen file in app/ renders inside this <Stack>.
// Providers that every screen needs (database, theme, share intent) get
// added here in later tasks.
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { THEME_SCHEMES } from '@whatsave/core';

const C = THEME_SCHEMES.whatsapp.dark;

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.bgSidebar },
          headerTintColor: C.textPrimary,
          contentStyle: { backgroundColor: C.bgMain },
        }}
      />
    </GestureHandlerRootView>
  );
}
