# ChatCraft

ChatCraft is a browser-based CSS studio for styling YouTube Live Chat overlays in OBS Studio. Everything runs locally in the browser with no backend, and every change updates the live preview right away.

<p align="center">
  <img src="./public/preview.jpg" alt="ChatCraft Studio" />
</p>

## What it does

- Includes 12 built-in presets ordered from darkest to lightest (Monospace Log, Compact Line, Acid Lime, Broadcast Slate, Ticker Bar, Frosted Smoke, Obsidian Mint, Midnight Steel, Velvet Dusk, Espresso, Warm Note, and Rose Quartz), plus a Saved tab where you can store custom presets in `localStorage`.
- Supports three message layouts: 1-line inline, 2-line stacked, and a horizontal bottom ticker bar.
- Lets you tune spacing, 2-color gradient card backgrounds, backdrop blur, borders, shadows, left accent bars, and top or left edge fade masks.
- Controls typography via Google Fonts (with automatic `@import`) or local system fonts, text outlines, emote and emoji sizing, avatars, role badges, and timestamps.
- Styles each viewer role separately (Regular, Member, Moderator, Owner) with optional name pills and card highlights, along with Super Chat, Super Sticker, Membership, and Gift / Jewels cards.
- Ships with 12 entrance animations and optional auto-hide fade-out using OBS-compatible `@keyframes`.
- Renders inside an isolated `iframe` that mirrors YouTube's Live Chat DOM (`yt-live-chat-*` and `yt-gift-message-view-model`), complete with vertical and horizontal 1080p viewports, zoom/pan/fullscreen controls, custom gameplay screenshot backdrops, Auto-Stream (`1x`, `2x`, `Raid`), manual event buttons, and a custom test message composer.
- Provides Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), collapsible icon rails on both sidebars, Pretty and Minified CSS output, one-click Copy CSS, `.css` file download, JSON import/export, shareable URL hashes, an in-app OBS setup guide, and an instant English/Indonesian (`EN`/`ID`) toggle.

## Tech stack

- React 19, TypeScript, and Vite 6
- Tailwind CSS v4 and Lucide React
- Vitest and React Testing Library

## Getting started

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev

# Run unit and integration tests
npm test

# Type-check and build for production
npm run build
```

## Using the CSS in OBS Studio

1. Open your YouTube Studio Live Control Room, click the three-dot menu in the chat window, choose "Pop out chat", and copy the URL (`https://www.youtube.com/live_chat?is_popout=1&v=YOUR_VIDEO_ID`).
2. In OBS Studio, add a Browser Source, paste the pop-out URL, and set the dimensions to `420 × 540` (half height), `420 × 1080` (full height), or `960 × 120` / `1920 × 120` for the horizontal ticker layout.
3. Click Copy CSS in ChatCraft and paste it into the Custom CSS box in the Browser Source properties.
4. Click OK. If fonts or colors do not appear right away, click "Refresh cache of current page" in the Browser Source properties.
