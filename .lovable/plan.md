# Admin-specific Reports API payload

## Goal
When the signed-in user's active role is Admin, omit the User ID (`report.user_name`) from Reports requests. Keep the existing User ID mapping and all report functionality for other roles.

## Confirmed current behavior
- The E-NFA Report screen reads the signed-in user's profile User ID and sends it as `report.user_name` to `/api/public/enfa-report`.
- The Reports handler validates the session, normalizes filters and calls the SAP report helper.
- The SAP helper always adds `user_name`, falling back to the SAP connection username when it is missing. Omitting it only in the screen would therefore not fix the final SAP request.
- The shared report wrapper already supports leaving out `user_name` when no username argument is supplied.
- Dashboard already verifies the active role against the user's assigned Custom Roles on the server. Multi-role users follow their selected role.
- Approvals and Print Form preparation also read the Reports endpoint for exact-record details; their record filters and existing display/workflow behavior must be preserved.

## Changes
1. **Use the verified active role.**
   - Resolve the signed-in user's assigned Custom Roles on the server and validate the selected role using the existing role resolver.
   - Treat only the active assigned Admin role as Admin, matching Dashboard behavior. Do not trust a role flag supplied in the request body.
   - Keep session checks and screen permissions intact. If role verification fails, return a controlled error rather than silently treating the caller as Admin.
2. **Omit the User ID end to end for Admin.**
   - On the Reports screen, skip the profile User ID lookup for active Admin and send the existing report filters without `user_name`.
   - Pass a server-verified omission option to the SAP report helper, which must suppress both supplied `user_name` and the SAP-connection-username fallback for Admin.
   - For all other roles, retain the existing username mapping, normalization and fallback behavior unchanged.
   - Use the same server decision for other authenticated consumers of the Reports endpoint while leaving their exact-record filters and workflow actions unchanged.
3. **Preserve everything else.**
   - Keep all report filter keys, including SAP keys with trailing spaces, and their current values unchanged. `usrid_from` and `usrid_to` remain report filters; do not remove them.
   - Do not change SAP API Settings templates, endpoint identities, credentials, headers, query parameters or middleware.
   - Keep Execute, results, search, export, previews, editing, attachments, loading and error behavior unchanged. Keep the shared wrapper's existing behavior for other APIs/callers.
4. **Verify.**
   - Add regression tests confirming that Admin's final SAP body contains no `user_name`, even when supplied by the caller or available as a connection fallback.
   - Confirm non-Admin payloads retain the current User ID mapping and all filters, and test active-role switching, unassigned Admin headers, failed role verification and Admin accounts without a saved profile User ID.
   - Exercise the Reports screen in Chromium with controlled responses: Execute as Admin and another role, inspect the outgoing payloads, switch roles and verify results/loading/error behavior without sending live SAP actions.
   - Run relevant existing tests and review the latest build checks. Live company SAP results will require deployment and an available authorized company account.

## Technical scope
Focused updates to `src/routes/_authed.report.tsx`, `src/routes/api/public/enfa-report.ts`, `src/lib/sap-report.server.ts` and small shared/server-only role or payload helpers with tests as needed. Inspect the alternate `runSapEnfaReport` entry point for compatibility; preserve its existing behavior unless it exposes the same requested Reports path. No database schema or middleware changes.
