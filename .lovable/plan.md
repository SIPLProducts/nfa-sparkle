# Email notification header logo

## Requested change
Use the supplied Anumati logo to the left of the existing workflow notification header text. Keep the current “ANUMATI · NOTIFICATION” caption and each notification’s heading unchanged.

## Implementation
1. Prepare the supplied logo as an email-safe image, preserving its artwork and proportions. Store it as a hosted asset and use an absolute HTTPS image address that email recipients can open without signing in.
2. Update only the shared HTML header in `src/lib/workflow-mail.server.ts`. Use a presentation table with the logo in the left cell and the existing caption and heading together in the right cell.
3. Vertically center both cells, leave approximately 16 pixels between the logo and text, and size the logo to fit without stretching. Allow the heading to wrap on narrow screens while keeping the logo beside it. Retain the existing header colors and all text.
4. Preserve the subject line, body, footer, plain-text email, recipients, sender configuration, SAP mappings, and sending behavior. Do not change password-reset or welcome emails, portal branding, or other screens.

## Verification
- Render all five workflow notification variants and inspect horizontal alignment, spacing, and text wrapping at desktop and narrow email widths.
- Confirm the image address returns the actual logo without authentication. Retain descriptive alternative text for email clients that block images.
- Run the existing email regression tests and confirm the latest build check is clean.
- Actual Quality/Production email-client appearance requires deploying the updated web release and checking a newly delivered notification; preview checks cannot establish live delivery.

## Scope
No database migrations, SAP changes, middleware changes, or workflow changes.
