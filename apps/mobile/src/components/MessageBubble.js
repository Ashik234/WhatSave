// One message bubble.
//
// Everything it needs arrives as props (no hooks reading context), so memo()
// can skip it when nothing about this message changed. With thousands of
// rows, re-rendering only the bubbles that changed keeps scrolling smooth.
//
// Media: the row's media_path (relative to the chat folder) becomes mediaUri
// in the chat screen. A media message's text is "IMG-1.jpg (file attached)"
// plus an optional caption: the attachment line is replaced by the media, the
// caption is shown under it. No file in the export -> "📎 IMG-1.jpg".
//
// Phase 2: `bookmarked` (a boolean, not the whole bookmarks Set) and
// `onLongPress(message)`. Both keep memo() effective: toggling one bookmark
// changes the `bookmarked` prop of ONE bubble, and onLongPress is the same
// function for every bubble (the screen creates it once). See note 13.
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getColor } from '@whatsave/core';
import MessageText from './MessageText.js';
import ImageAttachment from './media/ImageAttachment.js';
import VideoAttachment from './media/VideoAttachment.js';
import VoiceNote from './media/VoiceNote.js';
import FileAttachment from './media/FileAttachment.js';
import { splitMediaContent } from '../chat/mediaContent.js';

function Media({ message, mediaUri, fileName, colors, primary, fontScale }) {
  switch (message.mediaType) {
    case 'image': return <ImageAttachment uri={mediaUri} />;
    case 'video': return <VideoAttachment uri={mediaUri} messageId={message.id} />;
    case 'audio': return <VoiceNote uri={mediaUri} colors={colors} primary={primary} fontScale={fontScale} />;
    default: return <FileAttachment uri={mediaUri} fileName={fileName} colors={colors} fontScale={fontScale} />;
  }
}

// Set to true (development only) to log every bubble render to the Metro
// terminal: toggle a bookmark and you should see ONE line, for that message.
// Logs only the seq number, never message text.
const DEBUG_RENDERS = false;

function MessageBubble({
  message, mediaUri, isMe, showSender, firstOfGroup, highlighted, query,
  colors, primary, shape, fontScale, linkColor, highlightColor,
  bookmarked = false, onLongPress = null,
}) {
  if (__DEV__ && DEBUG_RENDERS) console.log('bubble render seq', message.seq);
  const { fileName, caption } = splitMediaContent(message.content);
  const hasMedia = Boolean(mediaUri && message.mediaType);
  // Attachment named in the text but not in the export: show it as a name.
  const text = hasMedia ? caption : fileName ? `📎 ${fileName}${caption ? `\n${caption}` : ''}` : caption;
  const textStyle = [styles.text, { color: colors.textPrimary, fontSize: 15 * fontScale, lineHeight: 20 * fontScale }];

  return (
    <View style={[styles.row, isMe ? styles.right : styles.left, firstOfGroup && styles.groupGap]}>
      {/* Pressable for long-press only. Taps on links, images and players
          inside still go to them: the innermost touchable wins. */}
      <Pressable
        onLongPress={onLongPress ? () => onLongPress(message) : undefined}
        delayLongPress={400}
        style={[
          styles.bubble,
          hasMedia && styles.mediaBubble,
          shape,
          { backgroundColor: isMe ? colors.msgOut : colors.msgIn },
          highlighted && { backgroundColor: highlightColor },
        ]}
      >
        {showSender && firstOfGroup && !isMe && (
          <Text style={[styles.sender, { color: getColor(message.sender), fontSize: 13 * fontScale }]}>
            {message.sender}
          </Text>
        )}
        {hasMedia && (
          <Media message={message} mediaUri={mediaUri} fileName={fileName ?? message.mediaPath}
            colors={colors} primary={primary} fontScale={fontScale} />
        )}
        {text !== '' && (
          <MessageText
            text={text}
            query={query}
            style={[textStyle, hasMedia && styles.caption]}
            linkColor={linkColor}
            highlightColor={highlightColor}
          />
        )}
        <View style={styles.footer}>
          {bookmarked && (
            <Ionicons name="bookmark" size={11 * fontScale} color={colors.textSecondary}
              accessibilityLabel="Bookmarked" />
          )}
          <Text style={[styles.time, { color: colors.textSecondary, fontSize: 11 * fontScale }]}>
            {message.timeLabel}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

export default memo(MessageBubble);

const styles = StyleSheet.create({
  row: { paddingHorizontal: 10, marginTop: 2 },
  groupGap: { marginTop: 8 },
  left: { alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  bubble: { maxWidth: '82%', paddingHorizontal: 9, paddingTop: 6, paddingBottom: 4 },
  mediaBubble: { paddingHorizontal: 4, paddingTop: 4 },
  sender: { fontWeight: '600', marginBottom: 2, paddingHorizontal: 2 },
  text: {},
  caption: { marginTop: 4, paddingHorizontal: 4, maxWidth: 240 },
  footer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 3, marginTop: 2, paddingHorizontal: 2 },
  time: {},
});
