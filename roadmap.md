# Phase 3: page-by-page polish

- [x] Revenue: KPIs first, Log entry dialog/sheet, last 30 days default, phone list rows, delete inside edit with confirm.
- [x] Locations: header action + overflow, compact tabs, subtitle counts, phone rows, desktop row menu, full-height detail.
- [x] Routes: Routes tab first, Start route cards, mileage stats only on Mileage tab.
- [x] Maintenance status badge menu and priority/age sort; Leads snap columns; Settings grouped sections.
- [x] Shared skeletons replace plain loading text; leftover check marks removed.
- [x] Inventory: move "Add item" into the page header.

# iPhone overlay safe areas

- [x] Shared Dialog, Sheet and Drawer safe-area spacing and 44px close targets.
- [x] Audit custom overlays: location details, receipt viewer, report/commission dialogs and command palette use shared primitives; RouteRunPage and ARPreview are normal pages within the safe-area layout, and photo capture/gallery are inline. Confirmed viewport-fit=cover and black-translucent PWA status bar metadata.
- [x] Screenshot and tap verification of location detail, report dialog, Quick Add, More and search at 393×852 with a simulated 59px top inset in standalone and browser modes; landscape side-inset and desktop checks passed. Used a temporary signed-in test user with browser-only sample data; real iOS hardware was not available.

# Phone app

- [x] Upgrade the web app to TanStack Start (needed before a phone app can be added). Not yet published; checkout, billing portal, account deletion and team invite emails were moved into the app but not exercised end to end.
- [ ] Add the phone app in this project. Waits on the user's next message.

# Upgrade review follow-up

- [x] Preserve plain URL values for Add location, trial signup, checkout returns and tab switches; verified CTA, reload, Add location, deep link and Back with the demo account without saving records.
