# Increase the email header logo size

## Scope
The current email header displays the Anumati logo at 108 × 46 pixels, with a 16-pixel gap and vertically centered text. Increase only the logo’s displayed size and matching header cell dimensions, preserving the existing template and notification behavior.

## Changes
- Increase the logo to approximately 144 × 61 pixels, preserving its proportions without stretching or cropping.
- Keep the logo to the left of the caption and heading, with a consistent 16-pixel gap and both cells vertically centered.
- Keep all header text, fonts, colors, other email content, and application links unchanged.
- Preserve the existing logo URL, inline attachment preparation, middleware forwarding, recipients, and notification triggers.

## Technical details
Update only the logo image dimensions and corresponding cell width in `src/lib/workflow-mail.server.ts`. Keep matching HTML width/height attributes and inline styles for email-client compatibility; retain the existing presentation-table structure rather than introducing flex layout.

## Verification
- Render pending and final approval emails at desktop and narrow phone widths. Confirm the larger logo remains proportional, aligns with the adjacent text, and does not cause horizontal overflow.
- Run the existing email-template, inline-image, and delivery checks to confirm links and attachment handling remain unchanged.
- Check the latest application build results.
- Actual Outlook/Gmail rendering requires checking a newly delivered email after deploying the updated web release; previously received emails will not change. No middleware update or database migration is needed for this sizing-only change.
