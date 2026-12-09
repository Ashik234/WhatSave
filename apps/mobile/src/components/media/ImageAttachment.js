// A photo in a bubble: thumbnail, tap for full screen.
//
// expo-image instead of RN's <Image>: it caches decoded images and, with
// recyclingKey, resets properly when FlatList reuses the view for another
// message (otherwise the old photo can flash before the new one loads).
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import ImageViewer from './ImageViewer.js';

export default function ImageAttachment({ uri, radius = 6 }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel="Open photo">
        <Image
          source={{ uri }}
          recyclingKey={uri}
          style={[styles.thumb, { borderRadius: radius }]}
          contentFit="cover"
          transition={120}
        />
      </Pressable>
      {open && <ImageViewer uri={uri} visible onClose={() => setOpen(false)} />}
    </>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 220, height: 160, backgroundColor: '#0002' },
});
