# Quality deployment recovery

- [x] Fix scanned SAP PDF viewing with bundled decoders and preview actions. Controlled browser checks verified all 10 uploaded scanned pages, exact-file download, reopening, phone actions, and invalid-PDF recovery. Live signed-in Production verification awaits deployment; no test account was created.

- [x] Restyle Email Configuration to the screenshot-inspired compact two-column form without Reply Email or behavior changes; controlled desktop, current-size, and phone checks passed, including disabled actions, validation, password toggle, and cleared state. Build OK; production permissions were not changed.

- [x] Add the UI-only Email Configuration screen with temporary editable fields, disabled saving/test sending, and existing SAP Settings access. Preview compilation passed; controlled signed-in desktop/mobile checks verified field behavior and cleared state. The current account correctly receives access denial; authorized-account verification remains unavailable with its present permissions.

- [x] Update My NFAs Edit with server-resolved User ID, dynamic record number, SAP Function/Initiator fields, sample-free MY NFA Select template, and focused rerunnable Quality settings update. Verified 38 regression tests and signed-in controlled popup fields; Save and other screens unchanged.
- [ ] Verify My NFAs Edit with a live company SAP record after deploying the updated app and applying `9300_my_nfa_select_edit.sql` — the signed-in SAP worklist currently returns no records.

- [x] Preserve SAP attachment messages and display them through shared Swal without changing document viewing; 11 parser tests and signed-in controlled success, empty-file, and missing-message checks passed. Live company SAP verification requires deployment and retry on the company server.

- [x] Recognize SAP FILE_BASE64 attached documents while preserving existing content aliases; nine response-shape regression tests passed and build OK. Uploaded text is incomplete JSON, so live company SAP attachment verification remains user-side after deployment.

- [x] Route Quality browser assets through the working Node application.
- [x] Package complete root and `public` assets with the Node server bundle.
- [x] Use a local Ramky logo in self-hosted releases.
- [x] Publish complete frontend releases without merging stale hashed assets.
- [x] Add a non-destructive Quality database-role password repair.
- [x] Document activation, recovery, rollback, and verification commands.
- [x] Detect and regenerate invalid Quality API keys.
- [x] Apply the settings-file password and recreate Quality containers on repair.
- [x] Require a username and password on the Quality dashboard address.
- [ ] Restore the deleted Quality compose file on the server (copy `deployment/Quality/backend/docker-compose.yml` via WinSCP), run `fix-db-roles.sh`, enable the dashboard login prompt — user to run on server.
- [x] Make Quality backend recovery select the deployed compose filename safely, validate API keys, and verify both Auth and Studio database roles.
- [x] Add a merge-safe User Management migration for login accounts, profiles, roles, permissions, and approval chains.
- [x] Make Print Form Detailed Description editable for Initiators and downloadable as PDF for Approvers.
- [x] Generate and privately version editable Initiator DOCX working documents while keeping Approver output PDF-only.
- [x] Embed Print Form logo and Detailed Description images directly in downloaded DOCX files.
- [x] Restore the stable state before the Microsoft Word Online request without reverting existing Print Form, Edit, DOCX image, alignment, or PDF functionality.

- [x] Make Initiator DOCX and Approver PDF share normalized sizing, content, and page dimensions.
- [x] Preserve image aspect ratios, cap images to printable width, retain merged table cells, and split multi-page PDFs on safe content boundaries.
- [x] Make the Approvals Print Form merge complete SAP details, local rich content, and approval-chain fallbacks before PDF rendering.
- [x] Keep SAP detail connection failures inside the dialog instead of opening a global 502 error page.
- [x] Restore Approver Data and Comments in the Approvals Print Form by resolving all existing SAP approval-field aliases with saved-comment fallbacks.
- [x] Match Approvals Print Form field, Approval Chain, and Comments data preparation to the Edit Print Form without changing shared workflows.
- [x] Load and merge complete Edit-equivalent data before opening the Approvals Print Form and Approver PDF.
- [x] Replace duplicated Approvals Print Form mapping with a tested shared resolver for nested SAP responses, saved rich content, approval aliases, and comments.
- [x] Load each Print Form logo dynamically from the configured SAP endpoint using the selected record's Company Code.
- [x] Load Print Form approval levels dynamically from the configured SAP endpoint using Plant, NFA Type, and Function, with saved-data fallback.
- [x] Restore Approvals Print Form approver names and fallback comments from the same record-specific Reports row used by Edit.
- [x] Remove missing-description dialog warnings and avoid flagging an optional blank Initiator as a failed Print Form source.
- [x] Display saved Print Form comments version-wise in previews, PDFs, and editable DOCX files.
- [x] Match downloaded PDFs to the reference A4 frame, spacing, safe pagination, footer numbering, and final-status watermark rule.
- [x] Prevent oversized saved rich-content images from widening the PDF capture or recreating the old Print Form layout.
- [x] Load current Print Form comments dynamically from the configured Comments API across Preview, Edit, Approvals, PDF, and DOCX.
- [x] Display the application-record creator as Initiator across Preview, Edit, Approvals, PDF, and DOCX without using SAP initiator data.
- [x] Restore Print Form PDF downloads to export the rendered Print Form itself while keeping Preview PDF downloads unchanged.
- [x] Improve the dynamic Print Form logo clarity, proportions, and alignment across screen, print, PDF, and DOCX.
- [x] Make the downloaded SAP middleware load its own `.env` reliably on Windows and use port 3008 consistently.
- [x] Make the downloaded middleware securely create missing `.env` and `systems.json` files on first startup.
- [x] Handle middleware port conflicts without an unhandled crash and preserve first-run secret guidance.
- [x] Keep explicit first-run Proxy Secrets and make the portal connection test verify authentication.
- [x] Distinguish middleware Proxy Secret failures from SAP authentication failures across SAP calls.
- [x] Rebuild Print Form PDF export as independently framed A4 pages matching the supplied reference layout.
- [x] Keep all four downloaded PDF borders visible and enlarge/reposition the DRAFT watermark to match the reference.
- [x] Preserve dynamic company logos losslessly in the Print Form preview and downloaded PDF without changing their reference placement.
- [x] Prevent Vite dependency re-optimization from splitting React's hook runtime and blanking the preview.
- [x] Attach the latest dynamic Print Form PDF only at the last configured approval level using the configured SAP payload.
- [x] Restore missing Approvals Print Form Function and Approval Chain from the configured SAP APIs without changing its layout.
- [x] Send the latest dynamic Print Form PDF with the Reject payload while preserving the configured endpoint and existing UI.
- [x] Keep SAP Preview connection failures inside Print Form flows instead of surfacing a global HTTP 502 error page.
- [x] Show an APPROVED watermark on final-approved Print Forms while preserving DRAFT for every non-final state.
- [x] Add a safe Quality-only migration that synchronizes all required SAP API settings without replacing application data or SAP credentials.
- [x] Show only the dynamic eNFA number returned by SAP after creation instead of retaining the temporary local number.
- [x] Standardize transient messages and destructive confirmations with SweetAlert.
- [x] Show only dynamic created NFA details and uploaded files on the Note for Approval page.
- [x] Keep the Report input card unchanged; show a properly sized results card only after Execute, with fixed controls/headings and row-only scrolling.
- [x] Keep My NFAs search, actions, and column headings fixed while only records scroll.
- [x] Keep Approvals search, actions, and column headings fixed while only records scroll.
- [x] Remove Detailed Description from the shared Preview while preserving Print Form and SAP document actions.
- [x] Add safe administrator-only user deletion with confirmation and linked-record protection.
- [x] Prevent false “Admins only” redirects while administrator roles are still loading after sign-in.
- [x] Keep global portal styles attached after Lovable preview route and hot reloads.
- [x] Align every User Management detail under a dedicated table heading without changing user actions.
- [x] Make Delete remove the selected user from User Management while preserving linked business history.
- [x] Hide system roles from the User Management Roles tab without changing saved role data or assignments.
- [x] Explain reserved system-role name conflicts without changing protected roles or custom-role creation.
- [x] Separate System and Custom Roles into dedicated views without changing saved role data.
- [x] Allow same-named custom roles with independent keys and distinguish them in user assignment controls.
- [x] Replace all active System Roles with matching Custom Roles while preserving users, permissions, and access.
- [x] Make the existing Approval Chain tab dynamically add, update, delete, save, and reload SAP approval levels without changing User Creation.
- [x] Enforce assigned Custom Role screen permissions across every page and its existing actions without changing saved users or permissions.
- [x] Allow Approvals users to load Print Form approval-chain details while keeping approval-chain management restricted.

- [x] Make every approver level load the same complete Print Form details as the Initiator without changing workflows.
- [x] Permanently bypass per-row visibility gaps for Approvals-authorized Print Form fallbacks while preserving SAP-first values.
- [x] Keep Approvals Print Forms usable with complete saved details when optional SAP requests hit an ngrok gateway failure.
- [x] Restore every saved Approval Chain remark for all approval levels and keep preview/PDF comment resolution consistent.
- [x] Apply SAP-driven Preview priority: DMS document, then SAP Detailed Description form, then existing Preview behavior.
- [x] Replace Preview selection with the current SAP response: Base64 PDF shows SAP Print Form; X shows saved web Print Form. Controlled signed-in checks verified both branches, downloads, errors, and record switching.
- [ ] Verify response-driven Preview against a live company SAP record — SAP report returned no records for the tested filters; requires an available SAP record.
- [x] Share the dynamic DRAFT/APPROVED watermark across displayed Print Forms and web Preview PDF downloads without changing SAP PDFs or workflow actions. Verified with 32 focused tests and signed-in controlled pending/completed previews, record switching, browser-print styling, and one correct watermark per downloaded PDF page; live SAP verification remains blocked by unavailable report records above.

- [x] Match X Preview to the complete existing Print Form using shared read-only data preparation, logo, and layout. Verified 62 focused tests and signed-in controlled identical content/width, seven levels, rich description, comments/history, logo, scrolling, Print, two-page PDF with one watermark per page, SAP PDF rendering, and invalid-response isolation. Current signed-in live SAP worklist returns no records; live company-record verification remains blocked as noted above.

# Approval email application links

- [x] Add dynamic environment-specific approval email links and exact application Preview selection.
- [x] Preserve the application destination through sign-in with existing access controls.
- [x] Run regression tests, browser checks, and build verification — 84 focused tests and nine controlled Chromium checks passed; build OK.
- [ ] Verify a newly delivered approval email against live Quality/SAP records after deployment — requires the company environment; no live email was sent here.

# Reports and final-approval preview times

- [x] Enable hide-User-ID / labelled-Time display in Reports Preview and newly generated portal approval PDFs, preserving SAP PDF/X selection and approval payloads.
- [x] Verify per-level API time propagation, completed previews, PDF rendering, and build checks — 67 focused tests and six controlled browser checks passed; Reports PDF downloaded, API times visible, build OK. Approval PDF generator tested; existing PDF export styling was not changed.
- [ ] Confirm the company application's post-final-approval SAP response and stored PDF — requires an authorized company account/response; middleware health is reachable, but no portal account matches the current user. Do not change existing stored PDFs or fabricate missing SAP times.

# Approval email logo and visible application link

- [x] Embed the existing logo and carry bounded inline attachments through direct and all middleware sending paths.
- [x] Add an explicit application link and safe missing-address diagnostics; document deployment address configuration.
- [x] Verify MIME, relay validation, notification regressions, browser layout/navigation and project checks — 120 focused tests, real-logo MIME, four desktop/phone layouts, and nine controlled navigation checks passed; build OK. Independent review finding corrected to preserve non-approval sending paths.
- [ ] Verify new delivered emails in company Outlook/Gmail after deploying web and middleware together — requires deployment and test inboxes.

# Approval logo delivery investigation

- [x] Verify the public PNG and inspect direct SMTP, generic relay, Quality relay and Production relay paths; template and links remain unchanged.
- [x] Add identifiable relay capability, attachment acknowledgements and separate preparation/forwarding diagnostics without duplicate resending.
- [x] Run regression, MIME and project checks — 126 tests, four decoded-logo desktop/phone layouts, middleware syntax and build checks passed; independent review clean.
- [ ] Activate updated middleware on the company server and verify a newly received email — requires company deployment access and an authorized test inbox. The running tunnel currently does not advertise inline-image capability.

# Email links open the main application screen

- [x] Keep exact-reference selection on Approvals and Edit NFA without automatically opening Preview; manual Preview and email destinations unchanged.
- [x] Verify 41 regression tests and eight controlled Chromium checks for main-screen selection, manual Preview, normal navigation, unavailable references, and sign-in return; build OK. Company email/SAP verification awaits deployment; no live workflow action was sent.

# Shared API loading overlay

- [x] Add centered, layout-preserving request tracking across portal APIs and Lovable Cloud calls.
- [x] Verify concurrent completion, failures, body reading, cancellation, interaction blocking, and browser behavior with controlled requests; real company workflow verification awaits web deployment.

# Role-specific Dashboard API payload

- [x] Omit User ID for the server-verified active Admin role; preserve other roles, permissions, and SAP transport.
- [x] Verify role-switch refresh, focused regressions, and build results — 43 regression tests and four controlled Chromium checks passed; build OK, independent review clean. Live company SAP verification requires deploying the updated web release.

# Word paste formatting in Detailed Description

- [x] Preserve Word paragraph formatting and semantic lists through paste, editing and reopening.
- [x] Verify focused regressions, shared editor/browser rendering and project checks without live SAP writes — 475 tests passed; ten controlled desktop/current-size Chromium checks verified paste, undo/redo, reopening, alignment toolbar and saved read-only display. Build OK.

# Admin Reports API payload

- [x] Omit Reports User ID end to end for verified active Admin while preserving other roles and filters.
- [x] Verify role and payload regressions, controlled Reports browser execution and build checks — 489 tests and five controlled Chromium checks passed; build OK, independent review found no high-severity defects. Live company SAP verification requires web deployment; no middleware change.

# Final Approval Time investigation

- [x] Trace Final Approval payload, PDF generation, Time parsing and active SAP endpoint templates. The PDF is prepared before the action, with date-only stamping; the supplied post-approval response already contains TIME2.
- [x] Review the additional supplied SAP response: USERID2 is 9001, DATE2 is 2026-12-22 and TIME2 is 11:58:33. This confirms the response includes final-level Time, but does not establish the Preview storage or replacement contract.
- [x] Verify final-PDF regression coverage preserving both SAP Times and existing Dates — 22 focused checks and all 490 tests passed; build OK. No approval or Preview behavior was changed.
- [ ] Confirm the SAP APPROVAL handler's committed Time/document sequence and supported PDF replacement contract — awaiting SAP code or documentation. The configured Upload Document operation does not document replacement semantics; do not repeat approval or guess a Time field.
- [x] Implement the owner-selected Option 1: missing acting-level Time uses local submission time in new Final Approval PDFs only; preserve SAP Times, Dates, other levels and Reject behavior. No approval API or SAP Time-field mapping changes.
- [x] Verify Option 1 regression coverage and compilation — all 499 tests passed, including final PDF render-input checks, existing SAP Time/Date preservation, acting-level selection and unchanged Reject/date-only behavior; build OK.
- [ ] Run controlled Chromium PDF rendering — blocked because the preinstalled Chromium executable is missing; no browser was installed.
- [ ] Verify a newly final-approved record and reopened SAP Preview in the company environment — requires deployment and an authorized company session; existing PDFs are not repaired and submission time is not SAP commit time.

# Remove only the global API spinner

- [x] Disconnect the global spinner boundary without changing the latest Final Approval Time update or other functionality.
- [x] Verify compilation, 18 approval Time regression tests, and controlled Chromium checks: no spinner during/after an API request, inputs remain usable, response preserved.

# Email Action Date format

- [x] Display 24-hour HH:mm:ss in all workflow Action Date rows; preserve date, IST timezone, timestamp source and all integrations.
- [x] Verify all five notification variants and rendered Action Date rows, midnight/date rollover and seconds — all 507 tests passed; build OK. No real email or SAP action was sent.

# Edit NFA approval levels through Level 15

- [x] Extend only the Edit NFA desktop table from L1–L6 to L1–L15 using existing SAP approver/status fields and dynamic empty-state column spans.
- [x] Run regression and compilation checks — all 507 tests passed and build OK; APIs, validations and workflows were not changed.
- [ ] Verify all level headings and values, blank levels, horizontal scrolling and record selection in a signed-in controlled browser session — the owner's account was unavailable and creation of a temporary test user was declined.

# Email review sentence

- [x] Replace the HTML review sentence with the requested plain text; leave the existing Open Application button and all workflow logic unchanged.
- [x] Verify rendered email wording, button preservation and compilation — all 510 tests passed and build OK; no live email or SAP action was sent.

# Report status radio buttons

- [x] Convert only the five Report Status checkboxes to single-select radio buttons while preserving their SAP filter fields and every other filter.
- [x] Verify single-selection mappings, unchanged filters and report payloads, regression tests and compilation — 20 focused tests and all 516 tests passed; build OK. No live SAP workflow action was sent.
- [ ] Verify the signed-in Report screen visually, including radio switching and Reset — the owner's account was unavailable and temporary test-user creation was declined.

# Edit NFA level spacing

- [x] Refine L1–L15 to compact 90px minimum widths and original 12px horizontal cell spacing; keep matching header/value alignment, Created and other fields unchanged, and retain table scrolling and phone cards.
- [x] Verify compilation and regressions — build OK and all 516 tests passed; only level presentation changed.
- [ ] Verify the signed-in layout at desktop and narrower widths — the owner's account is unavailable; no test account was created.
