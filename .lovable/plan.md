# Email copyright name

Replace the name beside the year in workflow email notifications with **Anumati**.

The line shown in the screenshot will read:

“© 2026 Anumati. All rights reserved.”

Keep the year automatic and preserve the copyright symbol, punctuation, “All rights reserved.”, and all other email content.

## Technical details

The shared workflow email template in `src/lib/workflow-mail.server.ts` currently uses the configured sender name for this copyright line. Change only that displayed copyright name to Anumati. Leave the actual sender settings, sender address, subjects, recipients, API mappings, and workflow behavior unchanged.

Update the existing email signature checks that currently expect the configured sender name in the copyright line to expect Anumati instead.

## Verification

Run the existing email regression checks and verify the copyright line across all five workflow notification variants, including configured and blank sender names. Confirm the year remains derived from the notification date.
