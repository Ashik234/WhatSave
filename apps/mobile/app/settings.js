// "/settings" — appearance, text size, about.
//
// Every option calls a ThemeProvider setter. The provider updates its state
// (so every screen re-renders in the new look at once) and saves the value
// in expo-sqlite's key-value store (so it survives a restart). See note 06.
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { THEME_SCHEMES, bubbleStyles } from '@whatsave/core';
import { FONT_SCALES, useTheme } from '../src/theme/ThemeProvider.js';
import MessageBubble from '../src/components/MessageBubble.js';
import { withAlpha } from '../src/components/MessageText.js';
import { prepareSampleFiles } from '../src/sample/loadSample.js';
import { setPendingImport } from '../src/import/pendingImport.js';

const MODES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']];
const FONT_LABELS = { 0.9: 'Small', 1: 'Default', 1.15: 'Large', 1.3: 'Larger' };

const PREVIEW_IN = { id: -1, kind: 'msg', sender: 'Priya', content: 'Are we still on for *Saturday*?', timeLabel: '10:41' };
const PREVIEW_OUT = { id: -2, kind: 'msg', sender: 'You', content: 'Yes! See you at 6 🎉', timeLabel: '10:42' };

function Chips({ options, value, onChange, colors, primary, dot }) {
  return (
    <View style={styles.chips}>
      {options.map(([key, label]) => {
        const on = key === value;
        return (
          <Pressable
            key={String(key)}
            onPress={() => onChange(key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.chip, {
              borderColor: on ? primary : colors.border,
              backgroundColor: on ? withAlpha(primary, 0.15) : 'transparent',
            }]}
          >
            {dot && <View style={[styles.dot, { backgroundColor: dot(key) }]} />}
            <Text style={[styles.chipText, { color: on ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const router = useRouter();
  const t = useTheme();
  const { colors, primary, mode, fontScale } = t;
  const chipProps = { colors, primary };

  const addSample = async () => {
    setPendingImport(await prepareSampleFiles());
    router.push('/import');
  };

  const bubble = (message, isMe) => (
    <MessageBubble
      message={message}
      mediaUri={null}
      isMe={isMe}
      showSender={!isMe}
      firstOfGroup
      highlighted={false}
      query=""
      colors={colors}
      primary={primary}
      shape={t.bubbleShape(isMe)}
      fontScale={fontScale}
      linkColor={mode === 'dark' ? '#53bdeb' : '#027eb5'}
      highlightColor={withAlpha(primary, 0.35)}
    />
  );

  const Section = ({ title }) => <Text style={[styles.section, { color: primary }]}>{title}</Text>;
  const Label = ({ children }) => <Text style={[styles.label, { color: colors.textSecondary }]}>{children}</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.bgSidebar }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Settings' }} />

      <View style={[styles.preview, { backgroundColor: colors.bgMain, borderColor: colors.border }]}>
        {bubble(PREVIEW_IN, false)}
        {bubble(PREVIEW_OUT, true)}
      </View>

      <Section title="Appearance" />
      <Label>Theme</Label>
      <Chips options={MODES} value={t.modeSetting} onChange={t.setModeSetting} {...chipProps} />
      <Label>Colors</Label>
      <Chips
        options={Object.entries(THEME_SCHEMES).map(([key, s]) => [key, s.name])}
        value={t.schemeKey}
        onChange={t.setSchemeKey}
        dot={(key) => THEME_SCHEMES[key].primary}
        {...chipProps}
      />
      <Label>Bubbles</Label>
      <Chips
        options={Object.entries(bubbleStyles).map(([key, b]) => [key, b.name])}
        value={t.bubbleKey}
        onChange={t.setBubbleKey}
        {...chipProps}
      />

      <Section title="Text size" />
      <Chips options={FONT_SCALES.map((s) => [s, FONT_LABELS[s]])} value={fontScale}
        onChange={t.setFontScale} {...chipProps} />

      <Section title="About" />
      <Text style={[styles.about, { color: colors.textPrimary }]}>
        WhatSave {Constants.expoConfig?.version ?? ''}
      </Text>
      <Text style={[styles.about, { color: colors.textSecondary }]}>
        Your chats never leave this phone.
      </Text>
      <Pressable onPress={addSample} style={styles.link} accessibilityRole="button">
        <Text style={[styles.linkText, { color: primary }]}>Add sample chat</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  preview: { margin: 16, paddingVertical: 10, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 },
  label: { fontSize: 13, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  chipText: { fontSize: 14 },
  about: { fontSize: 15, paddingHorizontal: 20, paddingTop: 6 },
  link: { paddingHorizontal: 20, paddingVertical: 14 },
  linkText: { fontSize: 15, fontWeight: '600' },
});
