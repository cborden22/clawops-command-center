# Architecture rules

- Keep Overview widget defaults and monthly/attention calculations in `src/lib/overview.ts` so presentation changes share testable rules without changing data hooks.
- Mobile root entry opens Today; explicit Overview navigation carries router state to keep the desktop root route accessible on phones without changing URLs.
- Settings uses one `?tab=` section key (home list + sections); legacy app/profile/security keys map to sections so old links keep working.
- Shared loading placeholders live in `src/components/shared/PageSkeleton.tsx`; never render plain "Loading..." screens.
