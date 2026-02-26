# Obsidian - React Version

This is the React version of Obsidian WhatsApp Chat Viewer, built with Tailwind CSS and Lucide React icons.

## Repository

[https://github.com/Ashik234/whatsapp-chat-viewer](https://github.com/Ashik234/whatsapp-chat-viewer)

## Live Demo

🚀 [View Live Demo](https://your-app-name.vercel.app) _(Update after deployment)_


## Setup

Install dependencies:
```bash
npm install
```

## Development

Run the development server:
```bash
npm run dev
```

## Build

Create production build:
```bash
npm run build
```

## Preview Production Build

```bash
npm run preview
```

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Lucide React (icons)
- JSZip (for .zip file parsing)

## Features

- Import WhatsApp exports from `.txt` and `.zip`
- Robust line parser with multiline message continuation support
- Message list rendering with grouped bubbles and date separators
- Real-time message search with highlight and up/down navigation
- Jump-to-date action from the header menu
- Analytics drawer for total message count, media-omitted count, and sender distribution
- Dark/light theme toggle
- Adjustable font size with live preview
- Responsive desktop/mobile layout
- 100% client-side processing (privacy-first)

## Project Structure

```
src/
├── components/       # React components
│   ├── ChatHeader.jsx
│   ├── ChatInterface.jsx
│   ├── ChatList.jsx
│   ├── DateSheet.jsx
│   ├── InfoDrawer.jsx
│   ├── Loader.jsx
│   ├── MessageList.jsx
│   ├── ProfileDrawer.jsx
│   ├── SearchToolbar.jsx
│   ├── SettingsDrawer.jsx
│   ├── Sidebar.jsx
│   ├── StatsDrawer.jsx
│   ├── Toast.jsx
│   └── UploadPanel.jsx
├── utils/           # Helper functions and parser
│   ├── helpers.js
│   └── parser.js
├── App.jsx          # Main app component
├── main.jsx         # Entry point
└── index.css        # Tailwind CSS
```

## Author

Created by [Ashik](https://github.com/Ashik234)

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
