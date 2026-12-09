// "/lab" — dev-only list of the learning exercises.
// Release builds never show it: __DEV__ is false there, so we redirect home.
import { Link, Redirect, Stack } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { THEME_SCHEMES } from '@whatsave/core';
import { EXERCISES } from '../../src/lab/exercises';

const C = THEME_SCHEMES.whatsapp.dark;

export default function LabIndex() {
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: 'Lab' }} />
      <FlatList
        data={EXERCISES}
        keyExtractor={(e) => e.id}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          // asChild: Link passes its navigation onPress to the Pressable.
          <Link href={`/lab/${item.id}`} asChild>
            <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: C.msgIn }]}>
              <Text style={styles.number}>{item.id}</Text>
              <Text style={styles.title}>{item.title}</Text>
            </Pressable>
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  separator: { height: 1, backgroundColor: C.border, marginLeft: 64 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 16 },
  number: { color: THEME_SCHEMES.whatsapp.primary, fontSize: 16, fontWeight: '700', width: 28 },
  title: { color: C.textPrimary, fontSize: 16, flex: 1 },
});
