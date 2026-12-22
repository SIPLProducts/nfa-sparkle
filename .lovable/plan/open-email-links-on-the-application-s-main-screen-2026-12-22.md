# Open email links on the application’s main screen

## Confirmed cause
The email URL already carries the application reference number. Both the Approvals and My NFAs screens match that number against their authorized worklist, select the matching record, and then explicitly open the Preview dialog. That last step causes the reported behavior.

## Changes
1. Keep the existing email destinations: pending approvals open Approvals; fully approved notifications open My NFAs (Edit NFA).
2. Use the reference number to locate and select the exact authorized application and bring it into view on the main screen. Do not automatically open Preview, Edit, or any other dialog.
3. Keep Preview available through its existing button. Preserve normal screen navigation, sign-in return destinations, approval actions, permissions, and the unavailable-application notification.
4. Keep email content, logo, clickable links, SAP requests, and payload mappings unchanged.

## Technical scope
Update the email-target callbacks in `src/routes/_authed.approvals.tsx` and `src/routes/_authed.nfa.my.tsx` to retain search and selection without calling `setPreviewOpen(true)`. Reuse the existing exact-reference matching in `useEmailApplication` and `findApplication`.

## Verification
- Add focused regression coverage for exact-reference selection without automatic Preview on both screens.
- Check email navigation with multiple records, pending and completed destinations, and an unavailable reference.
- Check that sign-in preserves the destination, manual Preview still opens, and normal navigation without an email reference remains unchanged.
- Run relevant existing tests, browser checks, and the build-error check.

No database migration or middleware change is required.
