# Projects Overview workspace

Sales Desk > Projects has List View and Overview View. The existing list and project editor remain available. Overview View keeps the selected project visible while switching between BOQ, Costing, Payments and Documents. BOQ opens by default; the summary Overview tab has been removed.

## Records and permissions

Workspace metadata is stored on the existing Sales CRM project (`workspace`). `/api/project-workspace/:projectId/:section` checks existing project visibility and assignment permissions. Costing also checks ownership of the linked sheet. Record linking requires the same customer and avoids orders or quotations assigned to another project.

## Costing

BOQ model and quantity come from the project. New costs use the Price List; saved costs are retained in one linked canonical costing sheet. Selling prices can come from a linked quotation, individual manual prices or a manually entered total. Quotation totals respect manual subtotal and discount. Gross margin excludes VAT. Missing prices remain explicit. A total selling override is allocated proportionally to cost, or quantity when total cost is zero. Costing changes autosave after a short typing pause and when switching tabs/projects. The compact indicator shows Saving, Saved, or Not saved with Retry. Incomplete entries are retained in `workspace.costingDraft`; missing values remain null and only complete pricing updates the canonical sheet. Saves are serialized per project on the client, use captured project IDs, and do not replace newer edits or the focused input. Pending changes are flushed when the page is hidden; leaving while edits remain unsaved uses the standard browser protection.

## Order Book references

The first row shows Order No., Order Date and Order Status. The second row contains editable Quotation No., Selection No. and Supplier fields. Quotation and selection inputs support both typed references and scrollable customer-specific choices from records the login can access. Selecting a quotation or selection saves immediately; typed reference and supplier changes autosave after a short pause or when leaving the field. Cleared values are saved too. A compact Saving/Saved indicator replaces the manual button, with Retry on failure. Queued edits retain their original project and do not overwrite newer changes. Assigned quotations and selections are excluded from other projects and rejected on conflicting saves. Selecting a quotation fills the Costing total selling field only when empty or zero, using its subtotal after discount excluding VAT. Existing non-zero totals, including totals from individual selling prices, are preserved along with saved unit costs. Later manual bulk totals remain editable. Reference inputs open across the entire field and offer larger scrollable options. Order Book linking is managed through the existing Edit Project form.

## Payments

Tracking version 2 preserves historical displayed receipts as `legacyPaymentReceived`. Only register entries explicitly marked Received increase receipts. Pending entries and new invoice uploads do not. Both Projects and the original Order Book use the same underlying order and calculation. Historical invoice-based receipts are preserved once when old orders are read. Production data files are excluded from source commits.

## Documents

Uploads use existing storage with project-scoped authorized access. Delivery notes, direct delivery uploads, project/linked quotations, customer PO attachments and invoices appear as source links where available. Rename and category changes apply to project metadata. Remove Project Link hides the link without deleting the original file. PDF/image previews open inside the application; downloads remain available for other formats.

## Loading and validation

Tabs load on demand and cache per project. Project changes and saves invalidate cached data. Autosave combines rapid edits and preserves unfinished prices; upload controls prevent repeated submission. Automated checks use isolated synthetic records. Run `node --test test/project-workspace.test.js`; run `scripts/project-workspace-qa.js` with Playwright available through `OOL_PLAYWRIGHT` for browser checks across all tabs, save actions and mobile layout.
