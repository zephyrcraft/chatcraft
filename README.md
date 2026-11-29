# ChatCraft

ChatCraft is a browser-based CSS editor for styling YouTube Live Chat overlays in OBS Studio. Everything runs locally in your browser with no backend, and every change shows up in the live preview right away.

Try it live: [trychatcraft.vercel.app](https://trychatcraft.vercel.app/)

<p align="center">
  <img src="./public/readme-hero.png" alt="ChatCraft Studio" />
</p>

## What it does

- 16 built-in presets: 12 landscape themes ordered from darkest to lightest, plus 4 vertical themes made for YouTube Shorts and vertical streams. You can also save custom presets to `localStorage` and back them up or restore them as JSON.
- Three message layouts (1-line inline, 2-line stacked, and horizontal bottom ticker), with top-down or bottom-up flow, custom corner styles, 2-color gradient backgrounds, card background images or frames, backdrop blur, shadows, accent bars, and edge fade masks.
- Palette extraction from an uploaded image and built-in WCAG contrast checks so text stays readable on stream.
- Interactive Google Fonts picker (with automatic `@import`) or local system fonts, separate author font support, text outlines, text glow, emote sizing, avatars, role badges, and timestamps.
- Separate styling for Regular, Member, Moderator, and Owner roles (name pills, custom tags, and card highlights), plus Super Chat, Super Sticker, Membership, and Gift / Jewels cards.
- Entrance animations, easing presets, and auto-hide exit animations built with OBS-compatible `@keyframes`, along with a Custom CSS tab for manual tweaks.
- Isolated `iframe` preview mirroring YouTube's Live Chat DOM (`yt-live-chat-*` and `yt-gift-message-view-model`) with vertical and horizontal 1080p viewports, zoom/pan/fullscreen, custom gameplay backdrops, PNG preview export, Auto-Stream (`1x`, `2x`, `Raid`), manual event triggers, a test message composer, and an optional Onyx studio pet overlay.
- Bilingual Command Palette (`Ctrl+K`), Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Pretty or Minified CSS output, one-click copy and `.css` download, shareable URL hashes with an import confirmation prompt, an in-app OBS guide, and an English/Indonesian (`EN`/`ID`) toggle.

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
