# WhatSave - WhatsApp Chat Viewer

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

WhatSave is a privacy-first WhatsApp export viewer.
It parses exported `.txt` files (or `.zip` files that contain a `.txt`) directly in your browser and renders a WhatsApp-like chat UI with search and analytics.
## Live Demo

🚀 [View Live Demo](https://whatsave.vercel.app)


## Repository

[https://github.com/Ashik234/whatsapp-chat-viewer](https://github.com/Ashik234/WhatSave)

## Privacy

- All parsing is local in the browser.
- No server upload is required.
- Your chat file never leaves your machine unless you choose to host/modify the app yourself.

## Current Features

- Import WhatsApp exports from `.txt` and `.zip`.
- Robust line parser with multiline message continuation support.
- Message list rendering with grouped bubbles and date separators.
- Real-time message search with highlight and up/down navigation.
- Search history tracking - automatically saves your recent searches.
- Saved searches - save frequently used search queries with filters for quick access.
- Advanced search filters (sender, date range, media only, links only).
- Jump-to-date action from the header menu.
- Date range filter to show messages between specific dates.
- Analytics drawer for total message count, media-omitted count, and sender distribution.
- Dark/light theme toggle.
- Multiple color schemes (WhatsApp, Telegram, Discord, Neutral).
- Customizable message bubble styles (Default, Rounded, Sharp, Minimal, iOS, Telegram).
- Adjustable font size with live preview.
- Responsive desktop/mobile layout.

## Limitations

- Media files are not rendered inline from export text.
- Missing attachments are shown as `[Media omitted]`.
- Date-jump accuracy depends on date markers and locale format in the export.
- Voice note/audio playback is not implemented.

## Quick Start

1. Export a chat from WhatsApp.
2. Choose `Without Media` for faster parsing (recommended).
3. Clone this repository and install dependencies.
4. Enter your display name exactly as it appears in the chat export.
5. Upload the `.txt` or `.zip` and click `Load Chat`.

## Local Development

Install dependencies:
```bash
npm install
```

Run the development server:
```bash
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

## Build for Production

Create production build:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## Mobile App (Android)

`apps/mobile` is a React Native (Expo SDK 58) port of the viewer. Chats are
imported by sharing a WhatsApp export to the app, stored in SQLite on the
phone, and never leave it. It shares the parser and themes with the web app
through `packages/core`.

It runs as an Expo **development build** (Expo Go can't receive shares):

1. Build and install the dev client once (and again when native modules or
   `app.json` plugins change):
   ```bash
   cd apps/mobile
   npx eas-cli build --profile development --platform android
   ```
   Open the link it prints on the phone to install the APK.
2. Start the dev server and scan the QR code with the dev client:
   ```bash
   npm run mobile:tunnel   # phone on any network
   npm run mobile          # emulator / same Wi-Fi (press a for Android)
   ```
3. Run the tests (parser, database, search, import pipeline):
   ```bash
   npm test
   ```

Phase 2 brings it to parity with the web app: search filters (sender,
dates, media, links), jump to date, bookmarks, chat stats, a media gallery
with a swipe viewer, a links list, and saved searches with search history.

Learning notes on how each web feature maps to native are in
[`docs/mobile/notes/`](docs/mobile/notes/), and the device checklists are
[`docs/mobile/phase-1-checklist.md`](docs/mobile/phase-1-checklist.md) and
[`docs/mobile/phase-2-checklist.md`](docs/mobile/phase-2-checklist.md).

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Lucide React (icons)
- [JSZip](https://stuk.github.io/jszip/) for `.zip` parsing

## Notes

- User-generated message content is HTML-escaped before rendering.
- External links are opened with `rel="noopener noreferrer"`.
- Search query regex is escaped to prevent invalid regex crashes.
- Menu interactions and date-jump fallbacks handle older browser behavior.

## Contributing

1. Fork the repository.
2. Create a branch: `git checkout -b feature/your-feature`.
3. Commit changes: `git commit -m "feat: add your feature"`.
4. Push branch and open a Pull Request.

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.

## Author

Created by [Ashik](https://github.com/Ashik234)

Note: This project is not affiliated with or endorsed by WhatsApp Inc.
