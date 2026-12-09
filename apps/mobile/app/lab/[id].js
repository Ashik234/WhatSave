// "/lab/01" … "/lab/10" — renders one exercise full screen.
// [id] in the file name is a dynamic segment (like /lab/:id in react-router).
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { NavigationIndependentTree } from '@react-navigation/native';
import { THEME_SCHEMES } from '@whatsave/core';
import { EXERCISES } from '../../src/lab/exercises';

export default function LabExercise() {
  const { id } = useLocalSearchParams();
  if (!__DEV__) return <Redirect href="/" />;

  const exercise = EXERCISES.find((e) => e.id === id);
  if (!exercise) {
    return (
      <View style={styles.missing}>
        <Stack.Screen options={{ title: 'Lab' }} />
        <Text style={styles.missingText}>No exercise "{id}".</Text>
      </View>
    );
  }

  const { Component, ownNavigation } = exercise;
  return (
    <>
      {/* Exercises draw their own header / safe area, so hide the router's. */}
      <Stack.Screen options={{ headerShown: false }} />
      {ownNavigation ? (
        // Exercise 5 has its own NavigationContainer. Nesting one inside
        // Expo Router's navigator throws unless it's an independent tree.
        <NavigationIndependentTree>
          <Component />
        </NavigationIndependentTree>
      ) : (
        <Component />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  missingText: { color: THEME_SCHEMES.whatsapp.dark.textSecondary },
});
