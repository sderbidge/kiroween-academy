# Tech stack and conventions

## Stack

- Phaser 3 (Arcade physics), TypeScript (strict), Vite.
- Hosted on GitHub Pages. `.github/workflows/pages.yml` builds and deploys on every push to `main`.
- No image or audio files. Art is painted into canvas textures in code. Music is played live with the Web Audio API.

## Commands

```
npm ci            # clean install (uses the public npm registry)
npm run dev       # local dev server
npm run build     # type-check, then production build into dist/
npx tsc --noEmit  # type-check only
```

## Conventions

- Run `npx tsc --noEmit` before every commit. The build must pass.
- Pixel art is drawn at native size and scaled up. Keep `pixelArt: true` and use whole-number scales.
- Colors for the world live in `src/theme.ts`. Do not hard-code palettes elsewhere.
- Balance numbers live at the top of their files: race tuning in `src/scenes/Race.ts`, difficulty and rival stats in `src/modes.ts`, prices in `src/items.ts`, `src/potions.ts` and `src/trails.ts`.
- Saves go through `src/save.ts` only. Old saves must keep loading. Add a default for any new field in `fresh()`.
- Every screen must support the mouse as well as the keyboard. Use `clickable` and `button` from `src/scenes/ui.ts`.
- When a scene sleeps (the courtyard does while a shop is open), reset held keys on sleep and wake.

## Gotchas

- `package-lock.json` must resolve from `registry.npmjs.org`. A private registry URL breaks CI with an E401 error.
- Production builds use the `/kiroween-academy/` base path (see `vite.config.ts`). Local dev uses `/`.
- Do not push to `main` directly. Use a branch and a pull request.
