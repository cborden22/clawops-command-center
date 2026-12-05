# Architecture rules

- Keep Overview widget defaults and monthly/attention calculations in `src/lib/overview.ts` so presentation changes share testable rules without changing data hooks.
- Mobile root entry opens Today; explicit Overview navigation carries router state to keep the desktop root route accessible on phones without changing URLs.
- Settings uses one `?tab=` section key (home list + sections); legacy app/profile/security keys map to sections so old links keep working.
- Shared loading placeholders live in `src/components/shared/PageSkeleton.tsx`; never render plain "Loading..." screens.
- Route-run stops and Quick Add collections both save through `src/lib/collectionSave.ts` (coin value, records, offline queue) so they always produce identical records.
- Wide report tables use the `.responsive-table` wrapper (labels set by `src/lib/tableLabels.ts`) so they stack into list rows on phones without per-table mobile markup.
- Shared overlay primitives use `data-safe-overlay` and global safe-area variables for hardware clearance; custom edge-to-edge overlays use the same rules so caller padding cannot hide controls under iPhone status bars.
