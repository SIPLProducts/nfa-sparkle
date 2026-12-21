# Approval email application link

## Goal
Add a clickable link to the specific NFA mentioned in each approval notification, while preserving email content, recipients, SAP mappings, and approval behavior.

## Confirmed current behavior
- The shared email template contains “You can review this NFA in the Anumati Portal.” as plain text, without a link.
- The notification generator receives the actual ENFA number.
- Pending approval notifications go to the next approver; fully approved notifications go to the initiator.
- Approvals and Edit NFA already provide SAP-backed record selection and Preview dialogs, but neither currently accepts an application number in the URL.
- Sign-in currently sends users to their first permitted screen rather than returning them to the application opened from an email.
- `/nfa/$id` loads a local record ID, so the SAP ENFA number must not be substituted into that route.

## Changes
1. **Generate an environment-correct application link.** Resolve the external portal address from the authenticated action request, using the valid browser origin and forwarded address as appropriate. Do not hardcode the production domain, Quality address, or record number. Keep the address as email-only context; do not add it to SAP payloads.
2. **Make the existing review sentence clickable.** Link “Anumati Portal” to the respective application while keeping the sentence and surrounding layout unchanged. Include the same URL in the plain-text email. Apply this addition to approval and fully approved notifications; leave rejection, send-back, and clarification notifications unchanged.
3. **Open the correct existing screen.** Pending approval links use `/approvals?enfa=<actual-number>`. Fully approved links use `/nfa/my?enfa=<actual-number>` for the initiator. After the existing authorized SAP list loads, match the exact `REFFLD`, select that record, and open its existing Preview. Do not use fuzzy matching or select another application if the requested number is absent.
4. **Retain the destination through sign-in.** When signed out, preserve the internal application path and its query during sign-in, then return there once the session and permissions finish loading. Only accept safe same-portal paths; reject external or malformed return URLs. Normal sign-in without a destination keeps its current behavior.
5. **Preserve access controls and workflow.** Use existing screen permissions and SAP-authorized lists. If the application is no longer available to the user, show a clear notice without revealing private data or enabling actions. Do not automatically approve anything, switch roles, or bypass permissions. Opening a regular screen without the email query must behave exactly as before.

## Technical details
- Update the notification caller in `src/routes/api/public/enfa-approve.ts` to supply a validated portal address solely to the email helper.
- Extend `src/lib/workflow-mail.server.ts` and add a small pure helper for link construction and safe internal return-path handling.
- Add optional, validated `enfa` URL search handling to the Approvals and Edit NFA screens. Coordinate automatic selection with their existing screen-entry resets, list loading, and preview state so the email target opens once rather than reopening after dismissal or refresh.
- Add optional sign-in return handling in `src/routes/auth.tsx` and the existing authenticated layout, without restructuring authentication or changing permissions.
- No database migration, SMTP change, middleware change, or SAP endpoint change is needed.

## Verification
- Test distinct application numbers, URL encoding, Production and Quality origins, invalid origins, and unsafe sign-in destinations.
- Keep existing recipient, subject, content, and approval tests passing; check non-approval notifications remain unchanged.
- In Chromium, follow the rendered email link to the correct application and verify the existing Preview opens for an authorized user.
- Check signed-out navigation returns to the same application after sign-in, missing applications do not select another record, and users without permission remain denied.
- Check regular sign-in and manual Approvals/Edit NFA navigation remain unchanged.
- Verify the latest build checks. Live SMTP delivery and internal Quality access will need verification after deployment if unavailable here.
