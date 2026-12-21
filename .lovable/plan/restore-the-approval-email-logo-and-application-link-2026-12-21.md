# Restore the approval email logo and application link

## Confirmed findings
- The supplied email shows a broken Anumati logo and an unlinked-looking review sentence.
- The current header uses an external HTTPS image. That URL returns HTTP 200 from this environment, but this does not confirm access from the recipient’s email client.
- The mail sender and all three middleware copies currently have no inline-image attachment support.
- The current generator links “Anumati Portal” only when it receives a valid application URL. The approval handler supplies a request-derived portal address, with a server-only `PORTAL_PUBLIC_URL` override.
- The screenshot does not establish whether the delivered message came from the latest release, lacked an application URL, or had its link altered by the client. Verify this before assigning a definitive cause.

## Implementation
1. **Trace the actual outgoing approval message.** Check the generator, handler and sending paths together. Compare a generated message with the supplied email; use the delivered message’s source if available to distinguish a missing anchor from client filtering or an older deployment. Add safe diagnostics for missing portal addresses without logging credentials or full email bodies.
2. **Embed the existing company logo in the message.** Use the supplied Anumati logo as a Content-ID inline image, with matching HTML and attachment identifiers. Keep the existing left-hand placement, dimensions, horizontal alignment and spacing. Prepare a small, bounded image attachment server-side rather than making recipients download the logo from the website. Do not use HTML Base64 image URLs. A logo preparation failure must never block the existing workflow notification; retain a safe fallback and record the failure.
3. **Support both sending paths.** Carry the inline attachment through direct sending and the middleware relay. Update the root, Quality and Production middleware copies consistently. Accept only the required bounded image fields and encoded content; do not permit caller-supplied filesystem paths or remote attachment URLs. Preserve authentication, SMTP settings, recipients, CC, retries and error handling. Password-reset, welcome and test emails remain unchanged.
4. **Make the application link unmistakable.** Keep the existing review sentence and its linked “Anumati Portal” text, and add a clearly labelled “Open Application” link below it for pending and fully approved notifications. Use email-safe presentation tables and inline styles, plus the same absolute URL in plain text. Generate the URL from the real application number and the correct environment: pending approval opens `/approvals?enfa=…`; final approval opens `/nfa/my?enfa=…`. Do not hardcode a company domain or record number.
5. **Prevent silent link omission.** Ensure the generator receives the approved server-resolved portal address on every approval notification path. Retain the existing server-only address override for deployments that rewrite the host; document its setup in the Quality and Production deployment examples. Validate the address and surface missing/invalid configuration in safe diagnostics rather than inventing a destination. Caller-controlled Origin must never establish official email links.
6. **Preserve application navigation and access.** Reuse the existing exact-record selection, preview opening and sign-in return behavior. No automatic approval, role switching, permission bypass, SAP payload change or recipient change. Rejection, send-back and clarification links remain outside this change.

## Verification
- Regression tests cover matching Content-ID and image content, relay/direct forwarding, bounded attachment validation and unchanged non-workflow emails.
- Inspect a composed MIME message: HTML and plain-text alternatives, inline PNG with Content-ID, and correct application URLs.
- Check pending and final notifications with different application numbers and Quality/Production addresses. Test missing or unsafe addresses without creating an incorrect link.
- Check the generated layout in Chromium at desktop and phone widths; exercise the actual application link through signed-out and signed-in navigation, including unavailable records and denied access.
- Run existing email, subject, recipient and application-link tests; confirm the project checks pass.
- Verify a new delivered message in Outlook and Gmail when suitable test inboxes are available. Browser and MIME checks alone do not prove compatibility in every email client; client policies can still restrict content.

## Deployment and scope
Deploy the updated web release and matching middleware release together. Existing delivered emails will not change; verify with a newly generated approval notification. No database migration or SAP configuration/payload change is planned. Live Quality/Production delivery requires access to those deployments and test inboxes.
