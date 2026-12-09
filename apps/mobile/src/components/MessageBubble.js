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
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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

function MessageBubble({
  message, mediaUri, isMe, showSender, firstOfGroup, highlighted, query,
  colors, primary, shape, fontScale, linkColor, highlightColor,
}) {
  const { fileName, caption } = splitMediaContent(message.content);
  const hasMedia = Boolean(mediaUri && message.mediaType);
  // Attachment named in the text but not in the export: show it as a name.
  const text = hasMedia ? caption : fileName ? `📎 ${fileName}${caption ? `\n${caption}` : ''}` : caption;
  const textStyle = [styles.text, { color: colors.textPrimary, fontSize: 15 * fontScale, lineHeight: 20 * fontScale }];

  return (
    <View style={[styles.row, isMe ? styles.right : styles.left, firstOfGroup && styles.groupGap]}>
      <View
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
        <Text style={[styles.time, { color: colors.textSecondary, fontSize: 11 * fontScale }]}>
          {message.timeLabel}
        </Text>
      </View>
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
  time: { alignSelf: 'flex-end', marginTop: 2, paddingHorizontal: 2 },
});
