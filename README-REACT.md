# Obsidian - React Version

This is the React version of Obsidian WhatsApp Chat Viewer, built with Tailwind CSS and Lucide React icons.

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

## Differences from Original

- Built with React 18 and Vite
- Styled with Tailwind CSS instead of vanilla CSS
- Uses Lucide React icons instead of Phosphor icons
- Component-based architecture
- Modern React hooks (useState, useEffect, useRef)
- Same functionality as the original
- All processing still happens client-side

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

## Features

- Import WhatsApp exports from `.txt` and `.zip`
- Robust line parser with multiline message continuation support
- Message list rendering with grouped bubbles and date separators
- Real-time message search with highlight and up/down navigation
- Jump-to-date action from the header menu
- Analytics drawer for total message count, media-omitted count, and sender distribution
- Dark/light theme toggle
- Responsive desktop/mobile layout
- 100% client-side processing (privacy-first)
