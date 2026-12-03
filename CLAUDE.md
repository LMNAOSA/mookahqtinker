# Mooka Boys HQ: strict rules for every session

These rules are mandatory. Follow them in every change to this repository.

## Visual System

- Ground: matte obsidian `#0B0B0A`.
- Archival ledger paper: `#EAE3D5`, with ink `#1A1714`.
- Structural hairlines: `1px solid rgba(255,255,255,0.12)`.
- `#C83E2B` is reserved strictly for the primary purchase trigger, `Acquire This Stone`. Use it nowhere else.
- `SHOP OPAL` (yard and room HUD) is the Fire line paper plate: ledger paper `#EAE3D5`, ink lettering, soft 10px corners and a play-of-colour edge (Lee, 2026-11-30). It is not red. The back chips (`Back to the yard` etc.) are its obsidian match. Styles in `components/compound/fire-line.css`.
- Banned: SaaS drop-shadow cards, purple/indigo gradients, rounded icon badges, and fake CSS wood/steel textures.

## Typography (`next/font/local`, self-hosted in `lib/fonts/`)

- `Cormorant Garamond`: display headers.
- `Plus Jakarta Sans`: body and specs.
- Label face (`--font-label`, set in `lib/fonts.ts`; Jost now, Circe Rounded once licensed files are supplied): uppercase, widely tracked labels, room names, telemetry, coordinates and carats, with `tabular-nums`. ExtraLight (200) only at `22px` and up on dark or scrimmed ground; smaller text uses Regular (400) or Light (300). No monospace fonts.
- `Caveat`: handwritten pioneer margin notes, rotated `-1.5deg`.
- `SHOP OPAL` and the back chips use Cormorant Garamond 600 caps (tracked, lining figures), matching the showroom they lead to (Lee, 2026-11-30).
- Opal purchasing experience (`/stones`, the showroom hall and case, and every stone page): serif only, no sans serif (Lee, 2026-11-30). Cormorant Garamond carries display (400), running text (500) and labels (600 caps, tracked, lining tabular figures). The `.opal-serif` wrapper in `app/stones/layout.tsx` remaps `--font-body` and `--font-label`; tokens are in `components/brand-tokens.css`. Nothing under 12px there except the stone-page thumbnail tags.

## Storefront & PDP Rules

- Never hijack vertical page scroll.
- Keep these above the fold: dual-light video (`Studio` vs. `Outdoor Daylight`), hand-scale photo, exact `L × W × D mm`, plain-English treatment status, and the 30-day inspection guarantee.
- Keep the 4-stage geological peel-back opt-in, immediately below the fold.
