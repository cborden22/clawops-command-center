# Architecture rules

- Keep Overview widget defaults and monthly/attention calculations in `src/lib/overview.ts` so presentation changes share testable rules without changing data hooks.
- Mobile root entry opens Today; explicit Overview navigation carries router state to keep the desktop root route accessible on phones without changing URLs.
- Settings uses one `?tab=` section key (home list + sections); legacy app/profile/security keys map to sections so old links keep working.
- Shared loading placeholders live in `src/components/shared/PageSkeleton.tsx`; never render plain "Loading..." screens.
- Route-run stops and Quick Add collections both save through `src/lib/collectionSave.ts` (coin value, records, offline queue) so they always produce identical records.
- Wide report tables use the `.responsive-table` wrapper (labels set by `src/lib/tableLabels.ts`) so they stack into list rows on phones without per-table mobile markup.
- Shared overlay primitives use `data-safe-overlay` and global safe-area variables for hardware clearance; custom edge-to-edge overlays use the same rules so caller padding cannot hide controls under iPhone status bars.
- The web app runs on TanStack Start (file routes in `src/routes/`, Tailwind v4 tokens in `src/styles.css`); signed-in pages live under the `_app` layout, which holds the account providers, so public pages stay free of account state.
- Existing pages keep React Router-style calls through `src/lib/router-compat.tsx`; redirects inside pages use `src/components/shared/Redirect.tsx`, because a rendered `<Navigate>` restarts on every re-render and loops on pages that read the location.
- Server-only logic called just by the app lives in `src/lib/*.functions.ts` (shared helpers in `src/lib/server-backend.server.ts`) and takes the caller from the bearer token `attach-supabase-auth` sends; anything with a fixed outside URL or a schedule stays a backend function under `supabase/functions/`.
- Every page renders on the server first: read `window`, `localStorage` and other browser APIs only inside effects or handlers, never at module scope or during render.
- Database writes built from optional fields go through `defined()` in `src/lib/utils.ts`, so an undefined field is left out rather than sent.
- No service worker is registered; `public/sw.js` only removes the old installed-app cache and must stay at that URL.
