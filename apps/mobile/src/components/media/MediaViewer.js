// Full-screen viewer that swipes left/right through a list of photos or
// videos (the media gallery's current tab).
//
// The swipe is a horizontal FlatList with pagingEnabled: each item is
// exactly one screen wide, and a fling stops on the next "page". Because
// every page has the same known width, getItemLayout lets FlatList compute
// where item N is without drawing the ones before it, which is what makes
// initialScrollIndex (open at the tapped item) work instantly.
//
// Videos: only the page on screen gets a player. Swiping away unmounts it,
// which stops playback and releases the decoder (useVideoPlayer cleans up),
// so a viewer over 100 videos still holds one player.
// See docs/mobile/notes/15-grids-and-viewers.md.
import { useCallback, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatDay } from '../../search/filters.js';
import { shareFile } from './FileAttachment.js';

const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

function VideoPage({ uri }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = false; });
  return (
    <VideoView player={player} nativeControls contentFit="contain" style={StyleSheet.absoluteFill}
      // A SurfaceView (Android's default) is its own window layer and can
      // draw over our top bar; a TextureView is an ordinary view.
      surfaceType="textureView" />
  );
}

export default function MediaViewer({ items, startIndex, chatDir, onClose, onShowInChat, onEndReached }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(startIndex);

  // FlatList wants this callback to never change (like the chat screen).
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0 && viewableItems[0].index != null) setIndex(viewableItems[0].index);
  }).current;

  const getItemLayout = useCallback((_data, i) => ({ length: width, offset: width * i, index: i }), [width]);

  const uriOf = (item) => `${chatDir}/${item.mediaPath}`;
  const current = items[index];

  const renderItem = useCallback(({ item, index: i }) => (
    <View style={{ width, height }}>
      {item.mediaType === 'video' ? (
        i === index ? <VideoPage uri={`${chatDir}/${item.mediaPath}`} /> : (
          <View style={styles.videoIdle}><Ionicons name="play-circle" size={64} color="#fff8" /></View>
        )
      ) : (
        <Image source={{ uri: `${chatDir}/${item.mediaPath}` }} recyclingKey={item.mediaPath}
          style={StyleSheet.absoluteFill} contentFit="contain" />
      )}
    </View>
  ), [width, height, index, chatDir]);

  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={onClose}
      statusBarTranslucent navigationBarTranslucent>
      <View style={styles.backdrop}>
        <FlatList
          data={items}
          keyExtractor={(m) => String(m.seq)}
          renderItem={renderItem}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={startIndex}
          getItemLayout={getItemLayout}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={VIEWABILITY}
          onEndReached={onEndReached}
          onEndReachedThreshold={2}
          windowSize={3} // the page on screen and one on each side
          initialNumToRender={1}
          extraData={index}
        />

        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          <View style={styles.titles}>
            <Text style={styles.sender} numberOfLines={1}>{current?.sender ?? ''}</Text>
            <Text style={styles.date}>{current?.ts ? formatDay(current.ts) : ''}</Text>
          </View>
          {current && (
            <>
              <Pressable onPress={() => shareFile(uriOf(current), current.mediaPath)} hitSlop={12}
                accessibilityLabel="Share">
                <Ionicons name="share-social-outline" size={24} color="#fff" />
              </Pressable>
              <Pressable onPress={() => onShowInChat(current)} hitSlop={12} accessibilityLabel="Show in chat">
                <Ionicons name="chatbubble-ellipses-outline" size={24} color="#fff" />
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  videoIdle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    position: 'absolute', left: 0, right: 0, top: 0,
    flexDirection: 'row', alignItems: 'center', gap: 20,
    paddingHorizontal: 16, paddingBottom: 10, backgroundColor: '#0008',
  },
  titles: { flex: 1 },
  sender: { color: '#fff', fontSize: 16, fontWeight: '600' },
  date: { color: '#ccc', fontSize: 12 },
});
