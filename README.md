# ChatCraft

ChatCraft is a browser-based CSS editor for styling YouTube Live Chat overlays in OBS Studio. Everything runs locally in your browser with no backend, and every change shows up in the live preview right away.

Try it live: [trychatcraft.vercel.app](https://trychatcraft.vercel.app/)

<p align="center">
  <img src="./public/readme-presets-styled.jpg" alt="ChatCraft — Styled Preset Preview (Risograph Zine)" width="100%" />
</p>

<table width="100%">
  <tr>
    <td width="33%"><img src="./public/readme-presets-default.jpg" alt="ChatCraft — Presets Gallery (YouTube Default)" width="100%" /></td>
    <td width="33%"><img src="./public/readme-component.png" alt="ChatCraft — Freeform Card Composer (Split View)" width="100%" /></td>
    <td width="33%"><img src="./public/readme-layout.jpg" alt="ChatCraft — Layout & Card Surface Controls" width="100%" /></td>
  </tr>
</table>

## What it does

- 12 WCAG AA-verified built-in presets (from YouTube Default and Cozy Talk to Anime Pop, Carbon Apex, Velvet Petal, and compact/horizontal styles) with search, category filters, favorites, local Update/Restore, `Save as New` / `Start from Blank` workflows, inline rename for saved presets, and JSON import/export.
- Freeform Card Composer (`Component` tab) with a lazy-loaded, resizable Split View (`30%–70%`) to drag, resize, rotate, reorder layers, and style individual pieces across all 8 chat card types.
- Three message layouts (1-line inline, 2-line stacked, and horizontal bottom ticker), with top-down or bottom-up flow, square/custom corner styles, 2-color gradient backgrounds, alternating row colors (up to 6), surface patterns, card background images or frames, backdrop blur, shadows, accent bars, and edge fade masks.
- Palette extraction from an uploaded image, custom portal color picker, isolated Studio Theme customization, and built-in WCAG contrast checks so text stays readable on stream.
- Interactive Google Fonts picker (with automatic `@import`) or local system fonts, separate author font support, text outlines, text glow, text gradients, emote sizing, avatars, role badges, and timestamps.
- Separate styling for Regular, Member, Moderator, and Owner roles (name pills, custom tags, and card highlights), plus Super Chat, Super Sticker, Membership, and Gift / Jewels cards.
- Entrance animations, easing presets, and auto-hide exit animations built with OBS-compatible `@keyframes`, along with a Custom CSS tab featuring a live syntax checker.
- Isolated `iframe` preview mirroring YouTube's Live Chat DOM (`yt-live-chat-*` and `yt-gift-message-view-model`) with 16:9 and 9:16 scene mockups, zoom/pan/fullscreen, container-aware HUD, custom backdrops, PNG preview export, Auto-Stream (`1x`, `2x`, `Raid`), manual event triggers, a custom chat composer (with optional custom username), and an optional Onyx studio pet overlay.
- Bilingual Command Palette (`Ctrl+K`) with global shortcuts, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Pretty or Minified CSS output, one-click copy and `.css` download, shareable URL hashes with an import confirmation prompt, an in-app OBS guide, a 7-step Quick Tour (`Alt+G`), and an English/Indonesian (`EN`/`ID`) toggle (`Alt+L`).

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
