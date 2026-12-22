# Consistent API loading overlay

## Goal
Show a centered loading spinner over the current screen whenever the portal starts an API request. Block interaction while requests are pending without moving or resizing the existing screen. Remove the overlay after completion, whether successful or failed.

## Confirmed current structure
The root layout wraps all portal screens in the shared authentication and query providers. API requests use several paths: direct browser requests, server-function calls, and the existing Lovable Cloud client. Some individual actions already maintain their own loading states, but the shared root does not currently render an API loading overlay.

## Implementation
1. Add one shared request-loading tracker for application API calls across sign-in, dashboard, Create/Edit NFA, Approvals, Reports, administration, and dialogs. Cover direct requests, server-function calls, and Lovable Cloud requests without changing their payloads, credentials, responses, or error handling.
2. Track concurrent requests with independently released pending entries. Keep the overlay visible until the last active request completes; a completed or failed request must not hide another request's spinner.
3. Release loading on success, HTTP errors, network failures, and cancellation. Track completion of the response body, not merely receipt of response headers, without changing how callers consume responses. Do not introduce retries, timeouts, or cancellation behavior.
4. Render one centered spinner with a subtle backdrop above screens and open dialogs. Prevent pointer and keyboard interaction with the underlying application while busy, preserve focus, and restore it afterward. Use an accessible loading announcement and reduced-motion behavior.
5. Preserve existing button/field loading states, messages, validation, permissions, SAP mappings, approval actions, and navigation. The overlay is additive and must not trigger submissions or dismiss dialogs.
6. Exclude images, fonts, scripts, PDF decoder downloads, analytics, and other non-API asset requests from the shared tracker. Server-only background work is covered by its initiating application request, not by a separate browser counter.

## Technical details
- Introduce a client-safe loading store and a root-level overlay, with browser-only tracking initialized before child screens start requests.
- Audit the existing request transports before wiring tracking so no request is counted twice or missed. Do not edit generated client files; integrate through supported transport options or a carefully scoped browser request layer.
- Keep server rendering safe, avoid server-global pending state, and make setup/cleanup safe during remounts and hot reloads.
- Keep the overlay outside document flow and above existing dialogs/notifications. Preserve the original response and rejection semantics for all callers.

## Verification
- Add focused tests for single requests, overlapping requests completing in either order, success, HTTP failure, network rejection, cancellation, body completion, asset exclusion, and setup/cleanup without duplicate tracking.
- Exercise delayed API responses in the running browser on representative screens and a dialog: overlay appears, blocks interaction without layout movement, and disappears on success and failure.
- Verify one completed request does not dismiss the overlay while another remains pending.
- Verify manual navigation and workflow controls work normally after loading, focus is restored, and existing messages remain visible.
- Run relevant regression tests and the latest compilation check. Use controlled responses without sending live approvals or changing company records.

No database migration, SAP configuration change, or middleware deployment is required. Live company-environment verification follows deployment of the web release.
