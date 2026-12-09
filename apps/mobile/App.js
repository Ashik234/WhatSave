// Each exercise lives in ./exercises. Switch the import to view another one.
//
// Root wrappers (added as exercises needed them):
// - GestureHandlerRootView (Ex 10): required once at the root for gestures.
// - SafeAreaProvider (Ex 4): lets SafeAreaView / useSafeAreaInsets read insets.
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Exercise from './exercises/Ex10Polish';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Exercise />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
