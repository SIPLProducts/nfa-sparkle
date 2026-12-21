# Approval Preview: User ID and Time

## Requested change
Remove the displayed User ID from each approver box in Approval Preview and display a labelled Time field using that approval level’s API time. Keep the existing arrangement, styling, dates, names, roles, comments, and approval behavior unchanged.

## Confirmed current behavior
- Approval Preview uses `RecordPreviewDialog` and the shared `EnfaDocument` for the web Print Form.
- The supplied response contains `TIME1`–`TIME15`; the first three values are `16:01:20`, `16:02:07`, and `16:02:41`.
- The existing approval-flow parser already maps those fields to each level’s `actedTime`, and the preparation helpers retain that value.
- The shared document currently displays User ID and an unlabelled time when available.
- Preview can alternatively display a complete PDF returned by SAP. Its contents are authored by SAP, not by the web form.

## Implementation
1. Add an opt-in approval-preview display setting to the shared document, leaving other callers’ defaults unchanged.
2. Enable that setting only for the Approvals screen’s web Preview. Hide the User ID line without removing the internal ID used for name resolution and approval matching.
3. Display `Time: HH:MM:SS` in each existing approver box using its own `actedTime` and the existing formatter. Keep missing or zero times empty under the existing missing-time convention; never substitute the current clock or sample values. Avoid displaying the existing unlabelled time twice.
4. Preserve the existing table, column widths, borders, fonts, dates, names, roles, comments, and watermark. Do not modify Report/Edit previews, workflow PDFs, emails, or document exports.
5. Leave SAP-returned PDFs unchanged. Removing User ID inside a SAP-generated PDF requires a corresponding SAP form change; do not replace the established PDF-first behavior or overlay fabricated fields.

## Verification
- Add regression coverage using distinct API times at multiple approval levels, including blank values and compact HHMMSS formatting; confirm merging preserves each level’s own time and internal User ID.
- Check the actual Approvals web Preview with isolated API responses: User ID is absent, each labelled Time matches its level, and the existing layout is retained.
- Check another preview caller to confirm its default display is unchanged.
- Run relevant existing tests and check the latest build result. Do not perform a real approval or create a SAP record for testing.

## Technical scope
Expected application changes: `src/components/document/EnfaDocument.tsx` and `src/components/report/RecordPreviewDialog.tsx`, plus focused tests beside existing approval-flow/Print Form tests. Existing parsing and API request/response mappings remain unchanged. No database migrations, endpoint configuration, credentials, middleware, or approval-action changes.
