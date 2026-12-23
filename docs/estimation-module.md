# Estimation module

Estimation appears below Maintenance. Admin has full access. MTS (including the legacy POOnly alias) can create estimations and can access an existing estimation only while tagged in its Engineers field. Creation automatically tags an MTS creator. Admin may remove or reassign any engineer. The API checks the original authenticated identity before the app's delegated-access mechanism. Staff and special grants to unrelated sections do not grant Estimation access.

Customer, project and location are independent text fields. Engineers reference existing active logins. Material prices and their categories are independent of Sales Desk pricing. Saved estimation rates are snapshots; updating or removing a master material does not alter existing sheets. Explicit rate refresh affects selected rows only.

## Run and verify

- `node --test test/estimation.test.js test/estimation-ui.test.js test/estimation-drag.test.js test/estimation-import.test.js test/estimation-navigation.test.js test/maintenance.test.js`
- `node scripts/estimation-preview.cjs` starts an isolated server at http://127.0.0.1:4186/estimation. It skips `.env` and uses `tmp/estimation-preview` only. Its default local Admin login is `admin@comfortzone.local` / `admin123`.
- With that server running, `node scripts/estimation-smoke.cjs` verifies authentication, static routes, actual Excel ZIP files, saving, register totals and deep links using disposable preview records.

The event-handler tests exercise rendering and row controls using a lightweight DOM stub. They do not replace a real browser visual review.

## Existing database storage

Estimation follows Administration's existing protected storage pattern. It uses the existing `public.administration_state` table with its own `estimation-v1` key; Administration continues using its separate `v1` key. No new tables, functions, grants, policies or migration are needed. The superseded new-table migration files have been removed to prevent accidental application.

Remote mode uses the same existing server service credential (`SUPABASE_ADMINISTRATION_KEY`, with `SUPABASE_CHEQUE_STORAGE_KEY` fallback). No key is exposed to the browser. Missing credentials or a database error fail explicitly instead of silently falling back to local data. The table already has RLS enabled and no anon/authenticated grants. The application session and engineer tags determine access through the server API.

Local mode uses atomic rename and a filesystem lock. Remote mode inserts only the dedicated Estimation key and uses timestamp compare-and-swap updates filtered by that exact key. Each estimation and the shared material price list additionally have versions. Stale edits return 409 rather than overwriting a colleague's changes. Previous revisions remain immutable through the API. Submitted, Won and Lost sheets require a new revision before editing.

## Editing and imports

Calculations round each supply/installation amount to two decimal places before summing. Missing rates are null, distinct from explicit zero. Provisional totals are marked; missing prices prevent leaving Draft. Materials autocomplete from an in-memory master cache, with keyboard selection. Category controls support add, rename, move, delete and collapse. Material grid cells edit inline, support rectangular paste, and Ctrl+Delete removes a material. Sheet rows offer duplicate, move, remove and optional save to master prices.

CSV/XLSX imports auto-map common column names and require preview confirmation. BOQ imports accept material names alone, including headerless lists with an optional serial-number column. Units, quantities and rates are optional; invalid numeric values become blanks with a review note. Rows without a material name are skipped. Exact, unambiguous master matches can fill missing values; explicit file prices, including zero, are preserved. Imported rows append to the sheet and autosave as a draft. Material Price List imports still validate description and unit. Price duplicate identity includes category, description, unit and supplier; imports can preserve or update existing prices. Requests are limited to 10 MB encoded content and 5,000 imported rows. The preview currently shows every imported row, which may be slow near the limit.

Changes autosave, with a compact synchronization indicator beside the page title. Draft edits are retained in tab session storage by user and estimation; failed material price edits are retained there too. Compatible drafts restore automatically after refreshing. Stale drafts are archived locally and the latest server copy is shown, without confirmation dialogs. Concurrent edits are not automatically merged and cannot overwrite a newer version.

Navigation renders the register shell immediately and shows cached summaries and sheets while refreshing them in the background. App navigation warms the register and up to three sheets in memory for the signed-in user; price loading runs independently. Project Details applies valid edits immediately and closes while its save runs. Each sheet has its own serialized save job, so switching projects does not lose pending changes or apply another project's response. Newer cached versions are protected from older reads. Pending jobs retain their drafts; user changes and logout clear in-memory caches. The title shows a spinner during background work, hides it when idle, and shows a warning if edits cannot sync. No saved tick is displayed.

The shared Material Price List supports locking; locked lists reject edits and deletion in both the UI and API. Material deletion requires confirmation. Sheet row deletion does not require confirmation; category deletion does. Both grids expand with the page rather than using a short vertical scroll area.

Drag a sheet row by its serial number to insert it before or after another row. Dropping onto a category header or subtotal appends it to that category and opens it. Moves retain the full item and autosave; preserved revisions remain read-only. Material suggestions and both material searches include category names. Sheet search temporarily expands matching categories without changing their saved collapse state.

BOQ import recognizes standalone section labels (including DUCT and known material categories); uppercase standalone labels are also recognized in tables containing units, quantities or rates. These labels set the category for subsequent materials and are excluded from material rows. Consecutive umbrella labels such as HVAC followed by DUCT do not create empty categories. An explicit per-row Category value takes precedence. Known master material descriptions and uppercase name-only material lists remain materials. The preview groups the imported materials beneath their detected categories before confirmation. Existing category names match without regard to case.

## Production release

Deploy code separately from local runtime JSON. Configure the existing project's private service credential in `SUPABASE_ADMINISTRATION_KEY` for Production; do not change the existing `SUPABASE_KEY` or `SUPABASE_URL`. Without the private credential, Estimation returns 503. Never expose this key to browser code or commit it.

Import the approved local material list into the dedicated `estimation-v1` record only. Back up its prior value, compare versions, preserve existing estimation records, and verify unrelated database records remain unchanged. Do not copy local customer records, sample estimations, or settings into production.

The register sends summaries, not item payloads, to the browser. Autocomplete is cached and calculations are local. The private snapshot storage reads the module state for server operations, following the existing app architecture. Very large archives may warrant future pagination and separate records. Migration testing was superseded by the user request to follow existing feature storage; no schema change has been applied.
