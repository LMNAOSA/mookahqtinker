# Deploying this copy (second repo + Vercel project)

Snapshot of `LMNAOSA/mookaboyshq` main at commit `4fbb556` (3 Dec 2026, after PR 59).
No git history, no `node_modules`, no `.next`, no `.env` files, no secrets.
Checked: a clean copy installs and `npm run build` passes.

## 1. Push to a new GitHub repo

Use git on the command line or GitHub Desktop. The browser "upload files" page
takes only 100 files at a time and this has about 210.

```bash
cd mookaboyshq-tinker
git init -b main
git add .
git commit -m "Initial copy of Mooka Boys HQ"
git remote add origin https://github.com/<you>/<new-repo>.git
git push -u origin main
```

## 2. Vercel project settings

| Setting | Value |
|---|---|
| Framework preset | Next.js |
| Root Directory | `mooka-hq-starter` (important: the app is not at the repo root) |
| Build command | default (`npm run build`) |
| Install command | default (`npm install`) |
| Output directory | default |
| Node.js version | default (20.x or newer) |

## 3. Environment variables (names only)

Copy the values from the existing Vercel project (Settings > Environment Variables).
Set them for Production and Preview. Env changes only apply to deployments built after them, so redeploy.

| Name | Needed? | What happens without it |
|---|---|---|
| `SITE_PASSCODE` | Yes, unless you set `SITE_GATE=off` | The passcode gate is ON by default on Vercel. With no passcode, nobody can get in. |
| `SITE_GATE` | Optional | `off` opens the site to everyone. Leave unset to keep the gate. |
| `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` or `SHOPIFY_STOREFRONT_ACCESS_TOKEN` | For real stones | `/stones` shows no live stones. |
| `SHOPIFY_STORE_DOMAIN` | Optional | Falls back to the store's built-in myshopify domain. |
| `MOOKA_CONSOL_PUBLISHABLE_KEY` | Optional | HQ whiteboard shows nothing from CONSOL. |
| `OPEN_METEO_API_KEY` | Optional | Weather falls back to MET Norway (works fine). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical links and sitemap point at `https://mookaboys.com.au`. |

Vercel sets `VERCEL`, `VERCEL_ENV`, `NEXT_PUBLIC_VERCEL_ENV` and `VERCEL_GIT_COMMIT_REF` itself.
`MOOKA_LOCAL_QA`, `MOOKA_PREVIEW_*`, `GATE_*` and `CI` are for tests only.

## 4. Things that behave differently on a new project

- **Passcode gate.** On by default. The shared code and the named logins
  (Eric, kogof, KeithF) work with the same `SITE_PASSCODE`. Using a different
  value signs everyone into this copy separately from the live site. While the
  gate is on, the site is `noindex`. Keep it on so Google never indexes a
  duplicate of mookaboys.com.au.
- **Shopify.** This copy talks to the REAL store. Carts and checkouts are real,
  and real stock shows. Demo stones only appear on Preview deployments.
- **Google Tag Manager.** `GTM-TS4MP4JN` is hardcoded in `app/layout.tsx` and
  fires on Production deployments. Your tinker visits will land in the live
  site's analytics. To stop that, delete or change that ID in this copy.
- **Domain checks in code.** `lib/stones.ts` treats only `mookaboys.com.au` and
  `www` as the public site. `components/InteractiveHQ.tsx` names the old
  project's `.vercel.app` hosts for the `?scene=night` / `?scene=day` test,
  which works on Preview deployments only. None of this breaks the new
  project; it just means preview-only tools follow Vercel's Preview environment.
- **Trade enquiry email and Supabase.** `opalparcels@mookaboys.com.au` and the
  CONSOL Supabase URL are hardcoded and point at the real ones.
- **Build-time downloads.** `npm run build` first fetches some showroom images
  from `cdn.openart.ai`. If that fails it prints a warning and carries on.
- **GitHub Actions.** `.github/workflows/` runs Playwright QA (on push and
  on pull requests). The jobs are self-contained and need no secrets; they use
  your GitHub Actions minutes. Delete the folder if you do not want them.
- **Domains.** Do not add mookaboys.com.au to the new project. Use the free
  `.vercel.app` address.

## 5. Size

About 71 MB unpacked. 55 MB of that is `mooka-hq-starter/media-originals/`
(source masters and the two pioneer videos). The site does not serve them;
the image-prep scripts in `scripts/` read them. Keep them if you will regenerate images.
No single file is over 15 MB, so GitHub accepts it without Git LFS.
