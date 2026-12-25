# Melody — React components

This is a React JSX implementation of the two supplied Melody pages. No iframe and no legacy HTML pages are loaded.

## Run locally
1. Open this folder in VS Code.
2. Open terminal in this folder.
3. Run `npm install`
4. Run `npm run dev`
5. Open the local URL shown by Vite.

## Routes
- `/` — Welcome page (signup/login modal)
- `/music` — Main music player

## Structure
- `src/pages/` — page-level React components
- `src/components/` — reusable sections, song cards, release cards, and auth modal
- `src/styles/` — original page styling, scoped so the two pages do not override each other

The demo account flow and favorite list use browser storage. Music uses the sample song list and sample audio URLs from the supplied page. Backend is intentionally not connected yet.
