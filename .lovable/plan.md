# Email notification wording

Replace only **eNFA** in the sentence shown in your screenshot:

- Current: “You can review this NFA in the eNFA Portal.”
- Updated: “You can review this NFA in the Anumati Portal.”

Keep “NFA”, “Portal”, and all other email text unchanged.

## Technical details

Update the sentence in the shared email template in `src/lib/workflow-mail.server.ts` so the wording is consistent across workflow notifications. Do not change subjects, sender settings, recipients, API mappings, or workflow behavior.

## Verification

Run the existing email regression checks and verify that all notification variants contain the updated sentence while retaining the other email content.
