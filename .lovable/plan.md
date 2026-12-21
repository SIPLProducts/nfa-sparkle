# Diagnose and restore the approval email logo

## Confirmed findings
- The supplied screenshot shows a broken logo beside the existing approval email header.
- The current public logo address returned HTTP 200 with PNG content during this investigation.
- The current portal code prepares a CID inline attachment and sends it to the configured email relay for approval notifications.
- The middleware source forwards validated inline attachments to SMTP, but its success response only acknowledges the message ID, not attachment handling.
- The running middleware reports version 1.1.0 and does not advertise inline-image support. This does not establish whether it is running the updated attachment code.
- The screenshot cannot establish whether the received email contains the inline attachment. The root cause remains unconfirmed; no further screenshot or email-file upload is required to begin the investigation.

## Implementation order
1. Make relay capability verifiable without sending an email. Add an explicit inline-image capability and identifiable release revision to the health response in all three middleware copies. Check the deployed relay against it, and provide exact deployment instructions if its release is outdated.
2. Add non-sensitive attachment acknowledgements to the relay response and server-side notification logs: attachment count, CID and byte count. Distinguish logo preparation from attachment forwarding. Do not log image content, credentials or recipient details. An SMTP acknowledgement must not be presented as proof of recipient rendering.
3. Verify the generated MIME message contains a matching HTML CID reference and PNG attachment with inline disposition. Correct any confirmed mismatch in preparation, relay forwarding or MIME composition, keeping the existing header layout and image dimensions.
4. Keep notification delivery non-blocking if image preparation fails, and record a useful failure category. Preserve the public-image fallback. Do not automatically resend a message after SMTP acceptance just because an attachment acknowledgement is absent; that risks duplicate notifications.
5. Deploy matching portal and middleware releases, then inspect a newly generated notification. If the relay confirms attachment handling but the recipient still shows a broken image, examine received message source or mail-gateway evidence when available before changing the delivery method. An email-file upload remains optional, not a blocker for the code and deployment checks.

## Preserve unchanged
- Existing email wording, subject, header alignment and footer.
- Both clickable application links, exact-record navigation and sign-in permissions.
- Recipients, SMTP settings, approval processing and SAP payload mappings.
- Non-approval notifications and previously received emails.

## Technical details
- Changes are limited to the existing workflow image preparation/delivery helpers, related regression tests and the three middleware copies.
- Retain bounded PNG-only attachment validation; never accept caller filesystem paths or arbitrary remote attachment URLs.
- Keep the existing email-log schema; add concise diagnostic markers to its existing source/error fields rather than introducing a migration.
- A relay reporting no capability should produce a deployment warning, not a false claim that it dropped the image and not a reason to disable notifications.

## Verification
- Test inline-capability reporting, attachment acknowledgement, exact PNG bytes, matching CID, composed MIME and image-fetch failure behavior.
- Test old-relay compatibility without duplicate sends and all three middleware copies.
- Run existing notification, recipient, subject and application-link regression tests and project checks.
- Check header layout and application links at desktop and phone sizes.
- Verify a new delivered message in available email clients with an authorized test inbox. Local MIME and browser checks do not guarantee rendering under every client or corporate mail policy; record any live-client verification still unavailable.
