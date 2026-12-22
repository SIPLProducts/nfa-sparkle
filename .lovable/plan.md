# Role-specific Dashboard API payload

## Requested behavior
- When Admin is the signed-in user's active role, omit the User ID property entirely: `{"dashboard":{}}`.
- For every other active role, preserve the current mapping: `{"dashboard":{"user_name":"<USER ID>"}}`, including existing trimming and uppercase conversion.
- A user assigned both Admin and another role follows the currently selected role, not merely the presence of an Admin assignment.

## Confirmed current behavior
- The Dashboard server function checks Dashboard permission, reads `profiles.username`, and requires a User ID for every caller.
- The shared Dashboard payload builder always includes `dashboard.user_name`.
- Screen permissions already validate the selected role against assigned Custom Roles on the server.
- Dashboard counts currently reload on entry/retry, but the counts effect does not explicitly depend on the selected role.

## Implementation
1. Resolve the caller's active Custom Role on the server using existing assigned-role validation; never trust a client-provided Admin flag. Retain the existing Dashboard permission check and fail safely if role verification fails.
2. Pass a server-resolved Admin indication through the Dashboard call to its payload builder. For Admin, omit `user_name` and bypass the missing-User-ID requirement. For non-Admin, retain the existing username lookup and validation.
3. Refresh Dashboard counts when the selected role changes, ignoring obsolete responses through the existing cancellation handling.
4. Keep endpoint selection, HTTP method, credentials, headers, query parameters, response parsing, status cards, loading overlay, and other API requests unchanged. Leave the saved SAP API Settings sample body unchanged.

## Technical scope
- `src/lib/dashboard-counts.functions.ts`: authenticated role resolution and conditional username requirement.
- `src/lib/sap/dashboard-counts.ts`: conditional property omission.
- `src/lib/sap-report.server.ts`: forward the role-dependent payload option without changing SAP transport.
- `src/routes/index.tsx`: role-change dependency for counts refresh only.
- Existing Dashboard tests plus focused server-role regression tests.

## Verification
- Assert Admin sends exactly `{"dashboard":{}}`, including when no username is saved.
- Assert non-Admin roles retain their own mapped User ID and existing missing-ID validation.
- Assert switching a multi-role user between Admin and another role changes the payload accordingly; an unassigned Admin selection must not remove the User ID.
- Verify role switching and Dashboard success/failure behavior in controlled browser checks; run focused tests and check the latest build results.
- Live SAP confirmation requires checking the deployed Dashboard request; no migration or middleware change is planned.
