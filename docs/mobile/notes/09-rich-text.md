# 09 — Rich text without HTML

Code: `packages/core/src/tokenize.js` (`tokenizeMessage`),
`apps/mobile/src/components/MessageText.js`.
Tests: `packages/core/test/tokenize.test.mjs`.

## On the web: HTML strings

`formatMessageContent` in `@whatsave/core` turns a message into an **HTML
string**: escape it, wrap `*bold*` in `<strong>`, links in `<a>`, search hits
in `<mark>`. React inserts that with `dangerouslySetInnerHTML`.

Two catches:
- It must escape the text first, or a message containing `<img onerror=…>`
  would run as code (XSS). That's why it's called *dangerously*.
- It only works where there's an HTML engine.

## On React Native: no HTML at all

There's no DOM, no `innerHTML`, no `<strong>`. Text is drawn with `<Text>`
components only. So the job is split differently:

1. **Shared, pure logic:** `tokenizeMessage(text, query)` returns **data**:

   ```js
   tokenizeMessage('see *this* https://x.io', 'is')
   // [ { text: 'see ',        bold: false, href: null,  highlight: false },
   //   { text: 'th',          bold: true,  href: null,  highlight: false },
   //   { text: 'is',          bold: true,  href: null,  highlight: true  },
   //   { text: ' ',           … },
   //   { text: 'https://x.io', href: 'https://x.io', … } ]
   ```

2. **Per-platform rendering:** RN turns each segment into a **nested
   `<Text>`**:

   ```jsx
   <Text style={base}>
     <Text>see </Text>
     <Text style={{ fontWeight: '700' }}>th</Text>
     <Text style={{ fontWeight: '700', backgroundColor: hl }}>is</Text>
     …
     <Text style={{ color: link }} onPress={() => Linking.openURL(href)}>https://x.io</Text>
   </Text>
   ```

Nested `<Text>` behaves like inline `<span>`s. It wraps as one paragraph and
**inherits** the outer style (color, size). That's the one place RN has a
cascade. Only `<Text>` can hold text. A string directly inside a `<View>` is an
error.

There's no escaping step, because nothing is ever parsed as markup. Text is
always just text. The XSS problem disappears.

The web could use the same tokenizer and render `<strong>`/`<a>`/`<mark>`
elements instead of building strings. One tokenizer for both apps means bold,
links and highlights behave the same everywhere.

## Links

A segment with `href` gets an `onPress` that calls `Linking.openURL`. Android
then opens the browser (or the matching app). There's no `<a>` and no `target`.
It's a press handler like any other.

## Highlight color

Search highlights use the theme's `primary` color at 35% opacity. RN accepts
8-digit hex colors (`#RRGGBBAA`), so `withAlpha('#00a884', 0.35)` →
`'#00a88459'`.
