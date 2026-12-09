// Registry of the learning exercises shown in the dev-only Lab.
// Lives in src/, not app/: every file under app/ becomes a route.
import Ex01ViewText from '../../exercises/Ex01ViewText';
import Ex02InputPressable from '../../exercises/Ex02InputPressable';
import Ex03Lists from '../../exercises/Ex03Lists';
import Ex04SafeAreaKeyboard from '../../exercises/Ex04SafeAreaKeyboard';
import Ex05Navigation from '../../exercises/Ex05Navigation';
import Ex06FilePicker from '../../exercises/Ex06FilePicker';
import Ex07CoreParser from '../../exercises/Ex07CoreParser';
import Ex08Storage from '../../exercises/Ex08Storage';
import Ex09ZipMedia from '../../exercises/Ex09ZipMedia';
import Ex10Polish from '../../exercises/Ex10Polish';

export const EXERCISES = [
  { id: '01', title: 'View, Text, StyleSheet', Component: Ex01ViewText },
  { id: '02', title: 'TextInput, Pressable, useState', Component: Ex02InputPressable },
  { id: '03', title: 'ScrollView vs FlatList', Component: Ex03Lists },
  { id: '04', title: 'Safe area, StatusBar, keyboard', Component: Ex04SafeAreaKeyboard },
  { id: '05', title: 'React Navigation stack', Component: Ex05Navigation, ownNavigation: true },
  { id: '06', title: 'Document picker + file reading', Component: Ex06FilePicker },
  { id: '07', title: '@whatsave/core parser + themes', Component: Ex07CoreParser },
  { id: '08', title: 'SQLite + kv-store', Component: Ex08Storage },
  { id: '09', title: 'Zip, media on disk, expo-image', Component: Ex09ZipMedia },
  { id: '10', title: 'Theme, swipe-to-reply, animations', Component: Ex10Polish },
];
