# Show User Name in email Action By

## Current behavior
The approval endpoint passes the signed-in portal User ID as `actor`. The shared email builder displays that value directly in Action By, which explains the “9002” shown in the screenshot.

## Change
Resolve the acting user's display name server-side in the shared workflow email builder using User Management's `profiles.full_name`:
- Match the existing acting User ID against `profiles.username`.
- If needed, use the existing actor email to find the corresponding profile.
- Use a nonblank name only when the match is unambiguous. If the lookup fails or no name exists, keep the current actor value so notifications still send.

Use the resolved name in the HTML Action By row and the equivalent plain-text By line. Apply the same resolution to approval, rejection, send-back, and clarification notifications.

## Preserve
Leave SAP User ID payloads, actor identity for approval-chain resolution, recipient selection, API mappings, subjects, SMTP configuration, logging, and workflow outcomes unchanged. Keep the previous removal of the standalone Approved badge.

## Technical scope
Update the email-display preparation in `src/lib/workflow-mail.server.ts`. Add focused name-resolution tests beside the existing workflow email tests. No schema, migration, middleware, or API-contract change is needed.

## Verification
- Verify User ID 9002 resolves to the corresponding profile name using controlled test data, without inventing a real user's name.
- Cover email fallback, missing/blank names, ambiguous matches, and lookup failure without blocking email preparation.
- Confirm both email formats use the resolved name while recipient and chain identities remain unchanged.
- Run relevant email regression tests and check compilation.

## Release
Deploy the updated web release to Quality. Previously sent emails will not change; confirm Action By in a newly generated notification after deployment.
