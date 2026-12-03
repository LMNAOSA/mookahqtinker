# Mooka Boys HQ — working foundation v0.1

## Start here

This is the **first coded version** of the approved HQ homepage, using supplied photographic assets as-is. There is no AI-generated page composite. The visitor layout differs from the reference montage: the real mobile page fills the phone viewport.

**Instant local prototype:** run `python3 -m http.server 8000` from the project folder and open `http://localhost:8000/preview/index.html`. No npm required for this preview. The preview includes working navigation/sections, live Andamooka clock, weather fetch when internet available, hotspots and mobile menu.

**Next.js website:** on a computer with internet access, run `npm install` then `npm run dev`; open `http://localhost:3000`. Routes: `/`, `/opal-sales`, `/workshop`, `/shed`, `/fire-pit`. `npm run build` to build, then deploy to Vercel by connecting a Git repository. The code is a starting point and has not yet had an npm production build in this environment.

## Approved assets, permanently preserved
- `source-masters/APPROVED_HQ_HERO.png` — exact 5456×3072 uploaded image; **never alter it**.
- `source-masters/APPROVED_UI_MOCKUP.jpeg` — exact approved design montage.
- `source-masters/APPROVED_M_MARK.jpeg` — original M source.
- `public/assets/*.webp` — resized, non-generative web-optimized copies for display (not altered with artificial filters or sharpening).
- `public/assets/headline-desktop.png` and `headline-mobile.png` — original approved title letterforms isolated from screenshot pending licensing the true webfont. The accessible HTML page heading remains real text for assistive technology.
- `public/assets/approved-m.png` — transparent extracted from actual user-supplied reference; exact SVG should eventually replace for maximum quality.

## Important unfinished pieces
- **Shopify:** intentionally not connected. The code contains **no old Shopify store URL or credentials**. Shopping bag is disabled until the user authorizes the replacement shop connection.
- **The Shed photo:** `shed-temp.webp` is cropped from approved UI montage as a temporary asset, replace with approved interior full-res image before launch.
- **Weather:** `app/api/weather/route.ts` uses public Open-Meteo coordinates near Andamooka, caches 10 minutes and gracefully handles outage. Local time uses Australia/Adelaide. The imagery remains fixed on approved golden-hour/dusk while more approved day/night variants are absent; no invented time selector.
- **Fonts:** exact display text is an extracted raster reference, because the commercial headline webfont was not supplied/licensed. Replace with licensed matching `@font-face` after comparison. Card title CSS is provisional.
- **Pioneers:** `altmook` has `src/assets/video/MinnieBerrington.mp4` and `JimShaw.mov`; these are *not* bundled in this starter. Migrate, optimize/transcode `.mov`, add provenance/disclosure, and build player for The Shed after homepage approval.
- **Opal twin:** integrate `altmook/src/components/opal/StoneTwin.tsx` and `ThreeOpalViewer.tsx` in a separate later phase; do not import an untested ~3000-line viewer into the HQ entrypoint.
- **Media performance:** preview check is not proof of full build or Lighthouse performance.

## Acceptance checklist for HQ v1
- Approved hero geometry, lighting and textures remain unchanged.
- Only exact approved site destinations; no digital town, SaaS widgets or added prose.
- Mobile hero truly uses 100dvh; cards are below the fold.
- Real Andamooka clock; weather API (when reachable); manual day/night selector absent.
- 4 navigation cards work; orange clickable hotspots have keyboard labels.
- No old Shopify account connection or credentials.

## Git strategy
Do not overwrite `LMNAOSA/altmook/main`. Either create a new repository for this Next.js app or a separate feature branch. Reuse selected assets and code after testing, not the old Vite homepage and old Shopify configuration.
