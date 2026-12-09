// Each exercise lives in ./exercises. Switch the import to view another one.
//
// SafeAreaProvider (from Exercise 4 on) must wrap the whole app once so
// SafeAreaView / useSafeAreaInsets can read the notch / nav-bar sizes.
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Exercise from './exercises/Ex04SafeAreaKeyboard';

export default function App() {
  return (
    <SafeAreaProvider>
      <Exercise />
    </SafeAreaProvider>
  );
}
