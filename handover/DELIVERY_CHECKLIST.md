# Delivery Checklist

## Scope — Original Component ($150)

- [x] Build React spray-paint SVG reveal animation
- [x] Use supplied undergroundradio SVG assets
- [x] Add realistic spray can movement and mist/particle effect
- [x] Shake can at start, then draw letters in order
- [x] Support desktop and mobile browser layouts
- [x] Dark and light theme modes
- [x] Add animation controls and PNG export (standalone demo)
- [x] Preserve user/browser preferences
- [x] Capture desktop and mobile screenshots
- [x] Create client handover documentation
- [x] Deploy live demo to Vercel

## Scope — Next.js Integration ($75)

- [x] Integrate spray component into Next.js `layout.js` background
- [x] Create `SprayBackground` client wrapper component
- [x] Fix TypeScript build errors in copied component files
- [x] Remove orphaned TanStack Router test file
- [x] Verify `npm run build` passes
- [x] Work on feature branch (not main)
- [x] Create combined PDF handover for client

## Verification

- [x] `spray-style-reveal` production build passed
- [x] `undergroundradio` Next.js build passed
- [x] Desktop canvas render checked
- [x] Mobile canvas render checked
- [x] PDF generated at `output/pdf/undergroundradio-spray-reveal-handover.pdf`

## Known Non-Blocking Notes

- ESLint reports 6 fast-refresh warnings from generated shadcn UI files in spray-style-reveal. Not runtime errors.
- Vite reports informational note about native tsconfig path resolution. Does not block delivery.
- npm audit reports dependency vulnerabilities in undergroundradio — pre-existing, not introduced by this work.
