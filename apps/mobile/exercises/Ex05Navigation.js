// Exercise 5: Navigation (React Navigation native stack)
//
// Learn:
// - No URL bar / <a href> in an app. Screens live in a STACK: navigate pushes
//   a screen on top, back pops it. Android back button + iOS swipe-back work
//   for free.
// - <NavigationContainer> once around the whole navigation tree.
// - createNativeStackNavigator() -> <Stack.Navigator> + <Stack.Screen name component>.
//   "native" = real iOS/Android navigation (header, animations) via react-native-screens.
// - Every screen gets props: { navigation, route }.
//     navigation.navigate('Chat', { chatId })   -> go, with params
//     route.params.chatId                        -> read params
//     navigation.goBack()                        -> back
// - Pass IDs in params, not whole objects. Shared data lives ABOVE the
//   navigator (here: React Context) so every screen sees the same state.
// - options / screenOptions control the header: title, colors, headerRight,
//   presentation: 'modal'.
// - Screens are NOT unmounted when you push another on top. The chat list
//   stays alive (scroll position kept) while you are inside a chat.
//
// Expo Router (file-based routing, used for the real app later) is built on
// top of this exact library — same navigation/route/options ideas.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

// ---------- fake data + shared state ----------

const INITIAL_CHATS = [
  { id: 'c1', name: 'Mom', unread: 2, messages: ['Did you eat?', 'Call me when free'] },
  { id: 'c2', name: 'Work Team', unread: 5, messages: ['Standup in 5', 'PR is merged', 'Deploying now', 'All green', 'Lunch?'] },
  { id: 'c3', name: 'Rahul', unread: 0, messages: ['See you tomorrow'] },
  { id: 'c4', name: 'Gym Buddies', unread: 1, messages: ['Leg day 💀'] },
  { id: 'c5', name: 'Priya', unread: 0, messages: ['Thanks!', 'Sent the file'] },
];

const ChatsContext = createContext(null);

function useChats() {
  return useContext(ChatsContext);
}

// ---------- screens ----------

function ChatListScreen({ navigation }) {
  const { chats } = useChats();

  return (
    <FlatList
      data={chats}
      keyExtractor={(c) => c.id}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => (
        <Pressable
          // navigate + params: only the ID, the Chat screen looks the rest up.
          onPress={() => navigation.navigate('Chat', { chatId: item.id, name: item.name })}
          style={({ pressed }) => [styles.chatRow, pressed && styles.chatRowPressed]}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.name[0]}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.chatName}>{item.name}</Text>
            <Text style={styles.chatPreview} numberOfLines={1}>
              {item.messages[item.messages.length - 1]}
            </Text>
          </View>
          {item.unread > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.unread}</Text>
            </View>
          )}
        </Pressable>
      )}
    />
  );
}

function ChatScreen({ route }) {
  const { chatId } = route.params;
  const { chats, markRead } = useChats();
  const chat = chats.find((c) => c.id === chatId);

  // Opening a chat marks it read -> badge disappears on the list screen
  // (which is still mounted underneath, so it updates live).
  useEffect(() => {
    markRead(chatId);
  }, [chatId, markRead]);

  return (
    <SafeAreaView style={styles.flex} edges={['bottom']}>
      <FlatList
        data={[...chat.messages].reverse()}
        inverted
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={styles.messages}
        renderItem={({ item }) => (
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>{item}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function ChatInfoScreen({ route, navigation }) {
  const { chats } = useChats();
  const chat = chats.find((c) => c.id === route.params.chatId);

  return (
    <View style={styles.infoScreen}>
      <View style={[styles.avatar, styles.avatarLarge]}>
        <Text style={[styles.avatarText, { fontSize: 40 }]}>{chat.name[0]}</Text>
      </View>
      <Text style={styles.infoName}>{chat.name}</Text>
      <Text style={styles.chatPreview}>{chat.messages.length} messages</Text>

      <Pressable onPress={() => navigation.goBack()} style={styles.closeButton}>
        <Text style={styles.closeText}>Close</Text>
      </Pressable>
      <Text style={styles.hint}>(or swipe down / press Android back)</Text>
    </View>
  );
}

// ---------- navigator ----------

const Stack = createNativeStackNavigator();

// WhatsApp-ish dark theme: start from DarkTheme, override colors.
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#00a884',
    background: '#0b141a',
    card: '#202c33', // header background
    text: '#e9edef',
    border: '#202c33',
  },
};

export default function Ex05Navigation() {
  const [chats, setChats] = useState(INITIAL_CHATS);

  // useCallback = same function every render, so ChatScreen's useEffect
  // (which lists markRead as a dependency) doesn't re-run in a loop.
  const markRead = useCallback((id) => {
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  }, []);

  return (
    <ChatsContext.Provider value={{ chats, markRead }}>
      <StatusBar style="light" />
      <NavigationContainer theme={theme}>
        <Stack.Navigator
          // Defaults for every screen
          screenOptions={{
            headerTintColor: '#e9edef',
            contentStyle: { backgroundColor: '#0b141a' },
          }}
        >
          <Stack.Screen name="ChatList" component={ChatListScreen} options={{ title: 'Exercise 5: Chats' }} />
          <Stack.Screen
            name="Chat"
            component={ChatScreen}
            // options can be a function of route -> title from params
            options={({ route, navigation }) => ({
              title: route.params.name,
              headerRight: () => (
                <Pressable
                  hitSlop={10}
                  onPress={() => navigation.navigate('ChatInfo', { chatId: route.params.chatId })}
                >
                  <Text style={styles.headerButton}>ⓘ</Text>
                </Pressable>
              ),
            })}
          />
          <Stack.Screen
            name="ChatInfo"
            component={ChatInfoScreen}
            options={{ presentation: 'modal', title: 'Chat info' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </ChatsContext.Provider>
  );
}

// Try:
// - Swap navigate for navigation.push('Chat', ...) and open a chat from inside a chat
//   (hint: add a button). navigate reuses an existing screen, push always adds.
// - Add navigation.popToTop() button in ChatInfo to jump straight to the list.
// - Set headerShown: false on ChatList and build your own header.
// - Change animation: 'slide_from_bottom' / 'fade' in screenOptions.
// - Add a "Settings" screen and a gear button in the ChatList headerRight.

const styles = StyleSheet.create({
  flex: { flex: 1 },
  separator: {
    height: 1,
    backgroundColor: '#202c33',
    marginLeft: 76,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  chatRowPressed: {
    backgroundColor: '#202c33',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2a3942',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarText: {
    color: '#e9edef',
    fontSize: 20,
    fontWeight: '600',
  },
  chatName: {
    color: '#e9edef',
    fontSize: 16,
    fontWeight: '600',
  },
  chatPreview: {
    color: '#8696a0',
    fontSize: 14,
    marginTop: 2,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: '#00a884',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#0b141a',
    fontSize: 12,
    fontWeight: '700',
  },
  messages: {
    padding: 12,
    gap: 6,
  },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
    backgroundColor: '#202c33',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bubbleText: {
    color: '#e9edef',
    fontSize: 15,
  },
  headerButton: {
    color: '#e9edef',
    fontSize: 22,
  },
  infoScreen: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
    gap: 8,
  },
  infoName: {
    color: '#e9edef',
    fontSize: 24,
    fontWeight: '600',
    marginTop: 12,
  },
  closeButton: {
    marginTop: 30,
    backgroundColor: '#00a884',
    paddingHorizontal: 30,
    paddingVertical: 10,
    borderRadius: 20,
  },
  closeText: {
    color: '#fff',
    fontWeight: '600',
  },
  hint: {
    color: '#8696a0',
    fontSize: 12,
  },
});
