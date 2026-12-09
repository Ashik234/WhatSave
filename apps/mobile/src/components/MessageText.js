// Message text with *bold*, links and search highlights.
//
// The web used to build an HTML string and insert it with
// dangerouslySetInnerHTML. React Native has no HTML. Instead,
// @whatsave/core's tokenizeMessage splits the text into segments
//   [{ text, bold, href, highlight }, ...]
// and each one becomes a nested <Text>. Nested Text in RN flows inline like
// <span>s, and inherits the outer Text's style.
import { memo } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import { tokenizeMessage } from '@whatsave/core';

// '#00a884' + 0.35 -> '#00a88459' (8-digit hex: the last two are alpha).
export function withAlpha(hex, alpha) {
  const a = Math.round(alpha * 255).toString(16).padStart(2, '0');
  if (/^#[0-9a-f]{6}$/i.test(hex)) return `${hex}${a}`;
  if (/^#[0-9a-f]{3}$/i.test(hex)) return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}${a}`;
  return hex;
}

function MessageText({ text, query = '', style, linkColor, highlightColor, numberOfLines }) {
  const segments = tokenizeMessage(text ?? '', query);
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {segments.map((s, i) => (
        <Text
          key={i}
          style={[
            s.bold && styles.bold,
            s.href && { color: linkColor, textDecorationLine: 'underline' },
            s.highlight && { backgroundColor: highlightColor },
          ]}
          onPress={s.href ? () => Linking.openURL(s.href).catch(() => {}) : undefined}
        >
          {s.text}
        </Text>
      ))}
    </Text>
  );
}

export default memo(MessageText);

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
});
