// A voice note / audio file: play-pause, progress, elapsed / total.
//
// useAudioPlayer creates a native player tied to this component (released
// when the row unmounts). useAudioPlayerStatus re-renders as it plays.
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatDuration } from '../../chat/mediaContent.js';
import { claimAudio, releaseAudio } from './audioFocus.js';
import { withAlpha } from '../MessageText.js';

export default function VoiceNote({ uri, colors, primary, fontScale = 1 }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);

  useEffect(() => () => releaseAudio(player), [player]);

  const toggle = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    claimAudio(player);
    // Finished: start over instead of "playing" from the end.
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.1)) {
      await player.seekTo(0);
    }
    player.play();
  };

  const progress = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;

  return (
    <View style={styles.row}>
      <Pressable onPress={toggle} hitSlop={8} disabled={!status.isLoaded}
        accessibilityLabel={status.playing ? 'Pause' : 'Play'}
        style={[styles.button, { backgroundColor: primary, opacity: status.isLoaded ? 1 : 0.5 }]}>
        <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color="#fff" />
      </Pressable>
      <View style={styles.body}>
        <View style={[styles.track, { backgroundColor: withAlpha(colors.textSecondary, 0.33) }]}>
          <View style={[styles.fill, { backgroundColor: primary, width: `${progress * 100}%` }]} />
        </View>
        <Text style={[styles.time, { color: colors.textSecondary, fontSize: 11 * fontScale }]}>
          {formatDuration(status.currentTime)} / {formatDuration(status.duration)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 230, paddingVertical: 4 },
  button: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 6 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%' },
  time: {},
});
