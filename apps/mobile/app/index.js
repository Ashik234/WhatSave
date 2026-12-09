// "/" — home. Temporary until the chats list (Task 10) replaces it.
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { THEME_SCHEMES } from '@whatsave/core';

const C = THEME_SCHEMES.whatsapp.dark;

export default function Home() {
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: 'WhatSave' }} />
      <Text style={styles.title}>WhatSave</Text>
      <Text style={styles.subtitle}>Your chats, on your phone. Coming together…</Text>
      {__DEV__ && (
        <Link href="/lab" style={styles.link}>
          Open Lab (exercises 1–10)
        </Link>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { color: C.textPrimary, fontSize: 28, fontWeight: '700' },
  subtitle: { color: C.textSecondary, fontSize: 14, textAlign: 'center' },
  link: { color: THEME_SCHEMES.whatsapp.primary, fontSize: 16, fontWeight: '600', marginTop: 24 },
});
