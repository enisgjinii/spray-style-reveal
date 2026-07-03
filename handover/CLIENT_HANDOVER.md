# Undergroundradio Spray Reveal - Client Handover

Date: July 3, 2026

## Summary

This project delivers a custom React animation for the supplied undergroundradio SVG letter assets. The logo is revealed as a spray-paint drawing effect, with a moving 3D spray can, mist particles, responsive sizing, dark/light themes, animation controls, and PNG export.

## What Is Included

- Custom React component for the SVG spray reveal animation.
- Responsive desktop and mobile layout.
- 3D spray can motion with shake, spray angle, mist, and particle details.
- Sequential letter reveal using the supplied SVG assets.
- Dark and light theme modes.
- Options menu with replay, pause/resume, skip, loop, speed, 3D tilt, spray can visibility, particle toggle, and PNG export.
- Keyboard shortcuts for quick testing:
  - Space: replay
  - P: pause/resume
  - S: skip to end
  - T: switch theme
  - D: download PNG
- Browser preference persistence for speed, loop, tilt, can visibility, and particles.
- Reduced-motion support: users who prefer reduced motion receive the completed logo without the full animation sequence.

## Main Files

- `src/components/UndergroundRadioSpray.tsx` - main animation component and exported imperative controls.
- `src/components/SprayCanMotion3D.tsx` - animated spray can visual.
- `src/components/SprayOptionsMenu.tsx` - floating controls menu.
- `src/lib/svg-spray-utils.ts` - SVG preparation, layout, path masking, and particle helpers.
- `src/lib/spray-preferences.ts` - local storage settings.
- `src/data/underground-radio-letters.ts` - ordered SVG asset data for the logo.
- `src/assets/underground-radio/` - final SVG asset folder used by the app.

## Run Locally

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite, normally:

```text
http://127.0.0.1:5173/
```

## Production Build

```bash
pnpm build
```

Preview the built output:

```bash
pnpm preview
```

## Verification Completed

The current working state was checked with:

```bash
pnpm lint
pnpm build
```

Results:

- `pnpm lint`: passed with 0 errors. It still reports 6 existing fast-refresh warnings in generated shadcn UI files.
- `pnpm build`: passed. Vite reports an informational warning that native tsconfig path support can replace the `vite-tsconfig-paths` plugin in the future.
- Desktop screenshots captured at 1440 x 900.
- Mobile screenshots captured at 390 x 844.
- Canvas pixel checks confirmed that the background and logo canvases render non-empty on desktop and mobile.

## Screenshots

Screenshots are included in `handover/screenshots/`.

- `desktop-dark-spraying.png` - desktop animation in progress.
- `desktop-dark-complete.png` - desktop completed dark theme.
- `mobile-dark-spraying.png` - mobile animation in progress.
- `mobile-dark-complete.png` - mobile completed dark theme.
- `desktop-options-open.png` - options panel during animation.
- `desktop-light-complete.png` - light theme with options panel open.
- `screenshot-checks.json` - automated canvas render checks.

## Delivery Notes

The implementation is client-ready for a React/TanStack/Vite project. The animation is designed to be reusable as a component and to work smoothly in modern desktop and mobile browsers.

No git history rewrite was performed.
