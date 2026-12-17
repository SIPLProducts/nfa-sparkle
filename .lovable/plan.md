# Update workflow email footer

## Change
Replace the workflow notification footer’s “Regards,” line and sender-name line with a single line reading **Anumati**. Apply the same sign-off to the plain-text version so both versions remain consistent across workflow notifications.

The shared HTML footer and plain-text sign-off are generated in `src/lib/workflow-mail.server.ts`.

## Preserve
Leave every other email detail unchanged, including the uppercase ANUMATI header, footer’s workflow-notification caption, message body, Action By names, subject, configured sender address, recipients, SAP mappings, and sending behavior. Do not change welcome or password-reset emails.

## Verification
Check the rendered HTML and plain-text sign-offs for all workflow notification variants, run the existing email regression tests, and confirm the latest application build result.

## Deployment
Deploy the updated web release to Quality to see the footer in newly sent notifications. Previously delivered emails remain unchanged. This text-only change requires no database migration or middleware update.
