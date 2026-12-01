# ChatCraft

**English** | [Bahasa Indonesia](./README.id.md)

ChatCraft is a browser-based CSS studio for styling YouTube Live Chat overlays in OBS Studio. Everything runs locally in your browser with no backend or account needed, and every tweak shows up in the live preview right away.

Try it live: [trychatcraft.vercel.app](https://trychatcraft.vercel.app/)

<p align="center">
  <img src="./public/readme-presets-styled.jpg" alt="ChatCraft — Cozy Talk Preset Preview" width="100%" />
</p>

<table width="100%">
  <tr>
    <td width="33%"><img src="./public/readme-presets-default.jpg" alt="ChatCraft — Presets Gallery (YouTube Default)" width="100%" /></td>
    <td width="33%"><img src="./public/readme-component.jpg" alt="ChatCraft — Freeform Card Composer (Split View)" width="100%" /></td>
    <td width="33%"><img src="./public/readme-layout.jpg" alt="ChatCraft — Layout & Card Surface Controls" width="100%" /></td>
  </tr>
</table>

## What it does

- Start from 12 built-in WCAG AA-checked presets (including YouTube Default, Cozy Talk, Risograph Zine, Anime Pop, Carbon Apex, and Cyber Ticker), or drop in any image to generate a matching palette with one-click Undo. You can search, filter by category, star favorites, save your own presets, update or restore built-ins locally, rename saved themes inline, and import or export JSON backups.
- Open the `Component` tab to launch a resizable Split View (`30%–70%`) for all 8 chat card types. Drag, resize, rotate, skew, and reorder layers, pick from 4 one-click Layout Recipes (`Nameplate`, `RPG Box`, `Cyber HUD`, `Clean Bubble`), align pieces with Quick Align, or attach one element to another using CSS Anchor Positioning (`Side`, `Align`, and `Gap`).
- Switch between 1-line inline, 2-line stacked, or a horizontal bottom bar, flowing top-down or bottom-up. Card Surface controls are split into Fill & Texture, Border & Shape, and FX & Ornaments, with gradients, up to 6 alternating row colors, surface patterns, local card images, backdrop blur, shadows, accent bars, edge fades, corner ornaments, holographic sweeps, and animated borders (`Rainbow`, `Pulse`, or `Shimmer` with your own color).
- Pick Google Fonts (with automatic `@import`) or local system fonts, set a separate author font, and add outlines, glow, or text gradients. Text color pickers display an inline WCAG contrast ratio (`AAA`, `AA`, or `Low`) right inside the popover. Style Regular, Member, Moderator, and Owner roles independently, adjust badge gap/glow and emote motion, and customize Super Chat, Super Sticker, Membership, and Gift / Jewels cards.
- Pair OBS-safe entrance and auto-hide exit `@keyframes` with a built-in Custom CSS editor featuring 6 quick-insert YouTube selectors, 6 ready-to-use snippets, `Tab` indentation, a one-click formatter, and live syntax checks.
- Preview changes in an isolated `iframe` mirroring YouTube's Live Chat DOM (`yt-live-chat-*` and `yt-gift-message-view-model`). Toggle Side-by-Side Compare to view your theme next to YouTube Default, test 16:9 or 9:16 OBS scene mockups, zoom and pan, export a PNG snapshot, run Auto-Stream (`1x`, `2x`, `Raid`) or Hype Bursts, send custom test messages, or toggle Onyx the optional studio mascot.
- Copy Pretty or Minified CSS in one click or download a `.css` file, check OBS Ready diagnostics, and jump to or copy individual CSS sections. Includes a bilingual Command Palette (`Ctrl+K`), Undo/Redo (`Ctrl+Z` / `Ctrl+Y`) that keeps preset selection in sync, shareable URL hashes with an import confirmation prompt, an in-app OBS Guide, a 7-step Quick Tour (`Alt+G`), and an English/Indonesian (`EN`/`ID`) switch (`Alt+L`).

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

# Run TypeScript type checks
npm run typecheck

# Run unit and integration tests
npm test

# Build for production
npm run build
```

## Using the CSS in OBS Studio

1. Open your YouTube Studio Live Control Room, click the three-dot menu in the chat window, choose **Pop out chat**, and copy the URL (`https://www.youtube.com/live_chat?is_popout=1&v=YOUR_VIDEO_ID`).
2. In OBS Studio, add a **Browser Source**, paste the pop-out URL, and set the size to `400 × 600` (standard), `420 × 1080` (full height), or `960 × 120` / `1920 × 120` for the horizontal ticker layout.
3. Click **Copy CSS** in ChatCraft and paste it into the **Custom CSS** box in the Browser Source properties.
4. Click **OK**. If fonts or colors do not update right away, click **Refresh cache of current page** at the bottom of the Browser Source properties.
