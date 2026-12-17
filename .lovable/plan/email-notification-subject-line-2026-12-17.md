# Email notification subject line

Update the inbox subject prefix to **ANUMATI ENFA NUMBER**, followed by the actual NFA number. Keep the existing workflow-status wording after the number unchanged.

For record 100066, a pending approval email will read:

**ANUMATI ENFA NUMBER 100066 — Awaiting your approval**

## Changes

1. Update the shared workflow subject construction so all notification types use the new uppercase prefix.
2. Keep the record number dynamic; do not hardcode 100066.
3. Preserve the existing status suffix, email body, recipients, sender settings, attachments, and SAP mappings.

## Technical details

The current subject is constructed in `buildWorkflowMail` in `src/lib/workflow-mail.server.ts` as `ENFA ${input.enfaNo} — ${heading}`. Change only its prefix to `ANUMATI ENFA NUMBER ${input.enfaNo} — ${heading}`.

## Verification

- Check subjects for pending approval, final approval, rejection, sent-back, and clarification notifications.
- Verify another record number remains dynamic.
- Run the relevant email regression checks and confirm no build errors.
- Live Quality or Production email delivery requires deployment of the updated web release; previously sent emails will not change.
