# Undergroundradio Spray Reveal — Client Handover

**Date:** July 12, 2026  
**Client:** imh0techp  
**Developer:** Enis Gjini (enisgjinii)

---

## Summary

This delivery includes a custom React spray-paint SVG reveal animation for the **undergroundradio** logo, plus integration into your Next.js application as a full-viewport homepage background.

The logo is drawn letter-by-letter with a 3D spray can, particle mist, responsive scaling, dark/light themes, and mobile-first layout.

---

## Deliverables

### 1. Standalone component package (spray-style-reveal)

- **Live demo:** https://spray-style-reveal.vercel.app/
- **GitHub:** https://github.com/enisgjinii/spray-style-reveal
- Reusable React component with options menu, keyboard shortcuts, and PNG export
- Original Vite/TanStack demo project for testing and reference

### 2. Next.js integration (undergroundradio)

- Spray animation wired into `layout.js` as the site background
- Branch: `feature/spray-background-layout`
- New wrapper: `ug_radio_ux/src/app/components/SprayBackground.tsx`
- All spray component files live in `ug_radio_ux/src/app/components/spraypaint-components/`
- SVG assets in `ug_radio_ux/public/assets/underground-radio/`

---

## Requirements Met

| Requirement | Status |
|---|---|
| Spray-paint drawing effect on supplied SVG letters | Done |
| Spells "undergroundradio" in correct letter order | Done |
| Shake can at start, then draw | Done |
| White spray on dark background / light mode support | Done |
| Mobile-first, responsive to screen size and zoom | Done |
| Spray can with particles along SVG paths | Done |
| Reusable React component | Done |
| Integrated into Next.js layout background | Done |

---

## What Is Included

- Custom React animation component (`UndergroundRadioSpray`)
- 3D spray can with shake, mist, and particle effects
- Sequential letter reveal using your 16 SVG assets
- Dark and light theme modes
- Responsive desktop and mobile layout
- Browser preference persistence (speed, loop, tilt, can visibility, particles)
- Reduced-motion support (shows completed logo without full animation)
- Options menu on the standalone demo (replay, pause, skip, loop, speed, tilt, export)
- Keyboard shortcuts on demo page: Space, P, S, T, D

---

## Key Files

### Standalone project (spray-style-reveal)

| File | Purpose |
|---|---|
| `src/components/UndergroundRadioSpray.tsx` | Main animation component |
| `src/components/SprayCanMotion3D.tsx` | Animated spray can |
| `src/components/SprayOptionsMenu.tsx` | Floating controls menu |
| `src/lib/svg-spray-utils.ts` | SVG layout, masking, particles |
| `src/lib/spray-preferences.ts` | Local storage settings |
| `src/data/underground-radio-letters.ts` | Ordered letter asset data |
| `src/assets/underground-radio/` | SVG assets |

### Next.js project (undergroundradio)

| File | Purpose |
|---|---|
| `ug_radio_ux/src/app/layout.js` | Root layout with spray background |
| `ug_radio_ux/src/app/components/SprayBackground.tsx` | Client wrapper for layout |
| `ug_radio_ux/src/app/components/spraypaint-components/` | All animation source files |
| `ug_radio_ux/public/assets/underground-radio/` | SVG assets |
| `ug_radio_ux/src/app/test/page.tsx` | Full demo/test page with controls |

---

## Run Locally

### Standalone demo

```bash
cd spray-style-reveal
pnpm install
pnpm dev
```

Open http://127.0.0.1:5173/

### Next.js app (undergroundradio)

```bash
cd undergroundradio/ug_radio_ux
npm install
npm run dev
```

Open http://localhost:3000/ — the spray animation runs as the layout background on every page.

Visit http://localhost:3000/test for the full demo page with theme toggle and keyboard shortcuts.

---

## Production Build

### Standalone

```bash
pnpm build
pnpm preview
```

### Next.js

```bash
npm run build
npm start
```

---

## Integration Notes

The spray background is mounted in `layout.js` behind all page content:

- Fixed full-viewport position (`fixed inset-0`)
- `pointer-events-none` so it does not block navigation or clicks
- Content (NavBar + pages) sits above at `z-10`
- Theme defaults to dark (black background, white spray)
- User preferences are read from `localStorage` on load

To disable the background temporarily, remove or comment out `<SprayBackground />` in `layout.js`.

---

## Verification Completed

| Check | Result |
|---|---|
| spray-style-reveal `pnpm build` | Passed |
| undergroundradio `npm run build` | Passed |
| Desktop screenshots (1440×900) | Captured |
| Mobile screenshots (390×844) | Captured |
| Canvas render checks | Passed |

Screenshots are in `handover/screenshots/`.

---

## Screenshots

- `desktop-dark-spraying.png` — animation in progress (desktop)
- `desktop-dark-complete.png` — completed dark theme (desktop)
- `mobile-dark-spraying.png` — animation in progress (mobile)
- `mobile-dark-complete.png` — completed dark theme (mobile)
- `desktop-options-open.png` — options panel open
- `desktop-light-complete.png` — light theme complete

---

## Support

If you need adjustments (timing, colors, letter spacing, or hiding the spray can after animation completes), reach out with specifics and we can iterate.

No git history was rewritten on either repository.
