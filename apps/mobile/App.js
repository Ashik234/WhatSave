import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { DEFAULT_SCHEME, THEME_SCHEMES } from '@whatsave/core';

export default function App() {
  const scheme = THEME_SCHEMES[DEFAULT_SCHEME];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>WhatSave Mobile</Text>
      <Text style={styles.subtitle}>
        Shared core works: default scheme = {DEFAULT_SCHEME}
      </Text>
      <Text style={styles.note}>
        Primary color from @whatsave/core: {scheme?.primary ?? 'n/a'}
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b141a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    color: '#e9edef',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 12,
  },
  subtitle: {
    color: '#8696a0',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  note: {
    color: '#00a884',
    fontSize: 12,
    marginTop: 16,
    fontFamily: 'monospace',
  },
});
