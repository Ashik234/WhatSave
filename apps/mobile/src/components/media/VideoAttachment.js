// A video in a bubble.
//
// Each video player holds a decoder and buffers in native memory. A chat
// with 50 videos must not create 50 players. So:
//   - until the bubble has been on screen, only a placeholder is drawn;
//   - once seen, a player is created (VideoView shows its first frame and
//     native controls: play, seek, fullscreen);
//   - when it scrolls off screen, it's paused;
//   - when FlatList unmounts the row (far away), useVideoPlayer releases it.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useIsVisible } from '../../chat/visibility.js';

function Player({ uri, visible, radius }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = false; });
  useEffect(() => {
    if (!visible) player.pause();
  }, [visible, player]);
  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      surfaceType="textureView" // scrolls with the list (a SurfaceView can lag behind)
      style={[styles.box, { borderRadius: radius }]}
    />
  );
}

export default function VideoAttachment({ uri, messageId, radius = 6 }) {
  const visible = useIsVisible(messageId);
  const [seen, setSeen] = useState(visible);
  useEffect(() => { if (visible) setSeen(true); }, [visible]);

  if (!seen) {
    return (
      <View style={[styles.box, styles.placeholder, { borderRadius: radius }]}>
        <Ionicons name="videocam" size={36} color="#fff" />
      </View>
    );
  }
  return <Player uri={uri} visible={visible} radius={radius} />;
}

const styles = StyleSheet.create({
  box: { width: 240, height: 180, backgroundColor: '#000', overflow: 'hidden' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
