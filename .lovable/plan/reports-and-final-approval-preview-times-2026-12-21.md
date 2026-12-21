# Reports and final-approval preview times

## Goal
Remove the displayed User ID from Reports web Preview and consistently show each approval level’s own API time, including after final approval, without changing approval identities, API mappings, layout, or workflow behavior.

## Confirmed findings
- Reports web Preview does not enable the display setting already used by Approval Preview; it therefore shows User ID and unlabelled times.
- The approval-flow parser already reads TIME1–TIME15 into the corresponding level’s actedTime.
- The portal-generated approval PDF uses the default document display and is generated before the approval request is sent to SAP. Consequently, it cannot include a final time that SAP assigns only when accepting that request.
- Preview displays a PDF when SAP returns Base64 and the web form when SAP explicitly returns X. Preserve this existing rule.
- The supplied API screenshot includes TIME1 and TIME2. Whether SAP fails to persist a final time, omits it from a later response, or merely stores a PDF created before that time existed remains unverified.

## Implementation order
1. **Verify the final-time source.** Compare the exact same application’s approval-flow response after final approval with its Reports detail response and returned PDF. Check each assigned level separately. Use existing authorized reads; do not execute an approval just for diagnosis. If the relevant live environment cannot be reached, obtain its post-final-approval response before claiming a storage cause.
2. **Fix Reports web Preview display.** Enable the existing hide-User-ID / labelled-Time display for Reports as well as Approvals, independent of overall status. Keep internal IDs for matching, names, permissions, and requests. Leave other screens’ display unchanged.
3. **Preserve API times end to end.** Trace the confirmed response through preparation and merging. Correct any demonstrated loss or substitution so TIME2 cannot inherit TIME1 and blanks cannot erase a valid same-level API time. Format HHMMSS and HH:MM:SS consistently; missing or zero values remain blank, never the browser clock.
4. **Align newly generated approval PDFs.** Use the same hide-User-ID / labelled-Time presentation in the portal-generated approval PDF, without changing the attachment payload or approval sequence. Include available API times only. Do not invent the acting approver’s future completion time.
5. **Handle SAP persistence separately.** If the post-final-approval API omits the final time, provide the SAP team the affected application, level, and sanitized evidence to verify persistence and response mapping. If the API has the time but the stored PDF lacks it, identify the pre-approval PDF limitation explicitly. Any SAP-side PDF regeneration or new attachment-update contract is separate work requiring a confirmed supported API; do not add speculative fields, repeat approvals, or replace SAP PDFs silently.
6. **Verify focused regressions.** Add tests for distinct per-level times, final-approved status, compact times, blank/zero times, and matching identities. Check Reports and Approvals web previews and the newly generated PDF with controlled responses, including the supplied TIME1 11:58:17 and TIME2 12:03:05. Confirm current PDF/X selection, layout, watermarks, comments, other previews, and approval payloads remain unchanged.

## Technical scope
- Presentation: `src/components/report/RecordPreviewDialog.tsx`, `src/components/document/EnfaDocument.tsx`, and `src/lib/approval-print-pdf.tsx`.
- Time propagation: the shared preparation/parser/merge helpers only where a regression is demonstrated.
- Keep SAP action endpoints, configured templates, credentials, and attachment mappings unchanged. No database migration.

## Acceptance and limits
Reports and Approval web Preview never show User ID and show each available API time under Time, before and after final approval. Newly generated portal approval PDFs use the same field presentation. Existing stored PDFs cannot be retroactively corrected by a preview styling change. Actual missing SAP timestamps require a SAP-side correction; the portal must not fabricate them.
