// One message bubble.
//
// Everything it needs arrives as props (no hooks reading context), so memo()
// can skip it when nothing about this message changed. With thousands of
// rows, re-rendering only the bubbles that changed keeps scrolling smooth.
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getColor } from '@whatsave/core';
import MessageText from './MessageText.js';

function MessageBubble({
  message, isMe, showSender, firstOfGroup, highlighted, query,
  colors, shape, fontScale, linkColor, highlightColor,
}) {
  return (
    <View style={[styles.row, isMe ? styles.right : styles.left, firstOfGroup && styles.groupGap]}>
      <View
        style={[
          styles.bubble,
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
        <MessageText
          text={message.content}
          query={query}
          style={[styles.text, { color: colors.textPrimary, fontSize: 15 * fontScale, lineHeight: 20 * fontScale }]}
          linkColor={linkColor}
          highlightColor={highlightColor}
        />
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
  sender: { fontWeight: '600', marginBottom: 2 },
  text: {},
  time: { alignSelf: 'flex-end', marginTop: 2 },
});
