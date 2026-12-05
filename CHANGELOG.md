# Changelog

2026-08-29: Added lib/pos/receipt-types.ts with shared Receipt interfaces aligned to the backend Prisma schema for POS receipt UI.
2026-08-29: Added PrintableInvoice component with mock receipt data, PHP formatting helpers, and store config for thermal-style receipts.
2026-08-29: Added ReceiptModal with post-checkout summary, print handler, and print-only CSS for thermal receipt output.
2026-09-29: Replaced window.location.reload() in InventoryTable with an onRefresh prop wired to the inventory page refetch.
2026-09-29: Improved BinAssignmentModal with current/new bin display, stricter Bin ID validation, and clearer API error messages.
2026-09-29: Restyled InventoryTable and BinAssignmentModal to design.md (mono/right-aligned numbers, secondary button, slate modal border).
2026-10-01: Fixed inventory page crash by passing the useInventory refetch function to InventoryTable's onRefresh prop.
2026-10-01: Phase 1 inventory foundation: shared API error helper, adjustInventory (new_count), BinLocation types, /api/auth/me and role permission hook.
2026-10-01: Phase 2 inventory modals: adjust modal rebuilt for new_count, bin picker via /bin-location, small stock movement modal edits.
2026-10-01: Live-tested stock endpoints; fixed API error helper to read details.message and blocked 0 in adjust modal (backend rejects it).
2026-10-01: Phase 3: inventory table SKU/ROP/Status, row actions menu with role gating, status tabs, sidebar sub-links, sub-path permissions, useInventory fixes.
2026-10-01: Fixed stock-in/out 500s: login now saves the token for API calls, and the dev mock-role header is sent only when logged out.
2026-10-01: Phase 4: ROP page live with search, category names, polling, role-gated Stock In/Out and Edit ROP saved via PATCH /products/{id}.
2026-10-01: Phase 5: adjustments page drops mock rows, logs real API movements (session only) with type, before/after and staff; removed mock-adjustments.
2026-10-01: Phase 6: design pass - inventory table header/border per design.md, file headers and function comments added to remaining inventory files.
2026-10-01: Cleanup: fixed textarea empty-interface lint error and removed unused mock-inventory.ts (fix_trigger.sh already removed).
2026-10-09: Added lib/admin/system-settings.ts with types, CRUD helpers, and status-aware error messages for /system-settings.
2026-10-09: Added the /dashboard/admin/system-settings page shell and SystemSettingsHeader with title and business-rules subtitle.
2026-10-09: Added SystemSettingsTable listing key, value, description and readable update date, with loading, empty and error states.
2026-10-09: Added SettingFormDialog for creating (POST) and editing (PATCH) system settings, with Add/Edit buttons and success banners.
2026-10-09: Added DeleteSettingDialog with a stronger warning for core business-rule keys, per-row Delete buttons and 404 refresh.
2026-10-09: Limited /dashboard/admin/system-settings to Admin and Manager and added a role-filtered System Settings sidebar link.
2026-10-09: Reviewed system settings files for header and function comments; added missing comments to the dashboard layout functions.
2026-10-09: Fixed system settings "no longer exists" banner being wiped by the list reload after a stale edit or delete.
2026-11-06: Added Purchase Orders subpage with expandable PO table, create modal (supplier, ROP quick-add, product search) and cancel flow.
2026-11-06: Purchase Orders: call PO and supplier detail endpoints, show supplier info panel, add size/thread/material product filters.
2026-11-06: Purchase Orders create form: per-line UoM dropdown with conversion factor, UoM-based default cost, sends ordered_uom and factor.
2026-11-06: Purchase Orders create form: hid the spin arrows on the unit cost input so users type prices instead of stepping from zero.
2026-11-06: Purchase Orders create form: searchable supplier combobox filters loaded active suppliers by company name.
2026-11-06: Purchase Orders create form: optional conversion-factor override, locked until Different pack size? is clicked.
2026-11-06: Purchase Orders create form: quieter conversion-factor override (pencil control, no extra paragraphs).
2026-11-06: Purchase Orders create form: shortened the line-items helper to one sentence.
2026-11-06: Purchase Orders create form: Yes/No confirm after editing a conversion factor that differs from the product record.
2026-11-06: Purchase Orders create form: dropped the Use default button; empty factor on blur restores the catalog lock.
2026-11-18: Receipt GET maps Decimal amounts and include* flags so returns/print totals are not ₱0.00; pending ₱ aliases only.
2026-11-18: Return rows show qty with UoM; full refunds use FULLY REFUNDED ₱0.00 on the on-screen summary.
2026-11-18: Invoice page skips Sale Completed; refund-all remaining, INV- header, hide ₱0 credit, sticky footers, Open invoice.
2026-11-18: Refund modal uses a line checklist plus Select all remaining; POST items omit uom so the API accepts bulk refunds.
2026-11-18: Approval request dates use formatReceiptDate so the table and details match invoice timestamps.
2026-11-18: Invoice history GET /transactions now sends search, page, and limit so list search and paging work.
2026-11-18: Invoice list filter bar adds type and start/end dates; search placeholder is invoice # / receipt ID.
2026-11-19: Approval details popup is now 500px with one close control, decision data first, and a collapsible raw payload.
2026-12-06: Products, adjustments, and expenses use shared shells and banners; the date calendar now imports the project class helper.
