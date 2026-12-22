# Final Approval Time in SAP Preview

## Confirmed findings

- The supplied screenshots for NFA 100301 show the web Print Form displaying the second approver’s Time as `11:58:33`, Postman returning `TIME2: "11:58:33"`, and the SAP Preview PDF showing the same approver’s Date but a blank Time. This points to a saved-document discrepancy; it does not demonstrate that SAP failed to save its approval Time field.
- Final Approval currently prepares a PDF **before** sending the approval action and includes that PDF in the action’s `file` / `file_path` fields.
- The PDF preparation reads the existing SAP approval flow, merges each level’s Time, and fills the acting approver’s missing Date through `stampActingApproverDate`. It does not fill the acting approver’s Time. A Time recorded by SAP when the action is accepted cannot appear in a PDF prepared before that action.
- Both shared approval-flow parsing and the Print Form document mapping recognize `TIME1` through `TIME15`. The existing PDF test explicitly retains a missing final Time instead of inventing one.
- The active Approved Button request template contains caller, reference, comment and PDF fields, but no explicit Date or Time input. The current action handler and payload builder do not provide a dynamic Time parameter.

## Objective

Ensure the final approver’s actual SAP Time appears in the saved SAP Preview, without changing Date handling, repeating an approval, inventing timestamps, or changing other approval actions.

## Implementation order

### 1. Verify the live SAP field and document lifecycle

Using an authorized read for the affected reference, compare the current record-specific approval response with the current Preview PDF. Establish whether `TIME2` is populated after Final Approval and whether Preview returns the portal-uploaded PDF or a separately generated SAP form.

Inspect the SAP approval request contract and approved attachment-update capabilities before changing payload fields. Do not assume that a read-response field such as `TIME2` is also a writable approval-action field. If SAP implementation details are unavailable, obtain its accepted Time field, format, timezone and document-generation/update sequence from the SAP maintainer.

No production record will be approved or reapproved as a diagnostic action.

### 2. Apply the fix at the confirmed source

- **If SAP records Time correctly but stores the pre-approval portal PDF:** prefer SAP completing the PDF from its committed approval values within its existing action. If SAP instead supports a separate attachment-only update, prepare the corrected PDF from the confirmed post-approval SAP flow and use that supported operation once, without sending another approval action. Preserve the existing approval result and distinguish an attachment-update failure from an approval failure.
- **If SAP generates the Preview itself:** correct its final-level Time binding and generation order so the form reads the corresponding committed `TIME<n>` alongside its existing Date field. This requires a SAP-side change, not merely a portal rendering change.
- **If SAP requires an explicit Time input and the field is not saved:** map only the documented field and format, using a SAP-approved authoritative timestamp source. Carry the same value through the supported action and document path. Do not substitute the browser clock or add guessed `Time` / `TIME2` fields.

Make the smallest portal change justified by the verified contract. Leave Date formatting and stamping unchanged. Preserve all earlier levels’ Times, caller identity, comments, reference selection, file naming, configured endpoints, permissions, email behavior and non-final actions.

### 3. Regression coverage

Add focused tests for the confirmed path:

- Each approval level keeps its own SAP Time; the final level cannot take an earlier level’s Time.
- A final Time already returned by SAP reaches the generated PDF unchanged.
- Missing Time remains missing rather than being fabricated.
- Date behavior and earlier approval data remain identical.
- If an explicit input is required, its documented field and format survive the authenticated handler and final SAP payload without changing other fields.
- If an attachment-only update is used, approval is sent exactly once and an update failure cannot trigger reapproval or duplicate workflow notifications.

### 4. End-to-end verification

Run the focused tests and full existing regression suite, then check the newest build result. Exercise the real Approvals and Reports preview screens with controlled responses, including successful final Time and missing-Time/error cases.

With a user-designated test record, verify the full live sequence: Final Approval request, SAP acceptance, post-approval `DATE<n>` / `TIME<n>` read, saved Preview PDF, and reopen from both screens. Compare the Date before and after. Do not claim that SAP persistence or its PDF is corrected until this live check passes.

## Technical scope

Likely portal touchpoints, subject to the confirmed SAP contract:

- `src/routes/_authed.approvals.tsx`: current pre-action PDF orchestration.
- `src/lib/approval-print-pdf.tsx`: shared PDF preparation.
- `src/routes/api/public/enfa-approve.ts`, `src/lib/sap-report.server.ts`, and `src/lib/approval-action-payload.ts`: only if SAP documents an explicit Time input or supported attachment correction.
- Shared approval-flow/document mappings and their tests, only where a verified field variant requires it.

Keep the existing Preview rule: a current SAP Base64 PDF displays the SAP PDF; an explicit X displays the web Print Form. Do not hide the saved-PDF problem by forcing web Preview.

## Dependencies and limits

SAP source code and a live post-approval response have not been inspected here. SAP-side storage/form changes require the SAP maintainer, and any live approval test requires a designated safe record. Previously stored PDFs will not change just because portal rendering is updated; repair them only through a documented SAP document-update operation, never by repeating Final Approval.
