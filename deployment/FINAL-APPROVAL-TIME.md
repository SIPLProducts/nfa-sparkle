# Final Approval Time investigation

## Owner-selected Option 1

For newly generated Final Approval PDFs only, fill a missing acting-level Time
with local PDF submission time (`HH:MM:SS`) from the same clock used by the
existing Date stamp. Preserve any nonzero SAP Time, every existing Date, and
all other approval levels. Reject PDFs and live web Preview mapping remain unchanged.
The existing `approve.file` carries the PDF; no API Time input, replacement
operation, second approval, or additional notification is introduced.

This is the PDF's submission time, not SAP's authoritative committed Time.
It can differ due to client clock/timezone, PDF rendering and request latency.
It does not alter SAP TIME fields or repair PDFs already stored. Exact agreement
with SAP's committed Time still requires the SAP contract described below.

## Evidence

The supplied NFA 100301 screenshots show `TIME1: "11:54:04"` and
`TIME2: "11:58:33"` in the SAP get_data response. The web form displays both,
while the saved Preview PDF displays only the first Time. Therefore the evidence
does not support claiming that SAP failed to persist TIME2.

The subsequent full record supplied by the user also includes `USERID2: "9001"`,
`DATE2: "2026-12-22"` and `TIME2: "11:58:33"`. This is response data, not the
APPROVAL handler implementation or a writable request contract. It further
supports investigating the saved PDF lifecycle instead of adding guessed Time
inputs or changing Date handling.

Before Option 1, the portal built the final PDF before submitting the approval.
Its PDF generator read and merged the existing approval flow, then stamped a
missing acting Date without filling a missing acting Time. The action sends that
already-generated PDF as `approve.file` with its configured `file_path`.
Both shared parsers already recognize the corresponding TIME1–TIME15 fields.

The active Approved Button template has no explicit Time input. The configured
Upload Document template accepts files but does not establish whether it can
replace the authoritative Preview PDF. Do not use it as an overwrite operation
without SAP confirmation. No production approval was submitted during this investigation.

## Required SAP confirmation

Inspect the APPROVAL handler and Preview implementation to establish:

1. When the final level's DATE and TIME are committed relative to attachment storage.
2. Whether Preview returns the uploaded PDF or renders an SAP form.
3. If SAP renders the form, whether the final box binds to the same level's TIME field.
4. If the uploaded PDF is authoritative, whether SAP can finalize it from committed
   values or exposes an attachment-only replacement operation (including document
   identity, authorization and failure behavior).
5. Only if explicit Time input is required: its accepted name, format, timezone and
   authoritative source. A get_data output field does not establish a writable input.

## Safe correction and verification

For an exact committed-Time correction, use SAP's committed Time, not submission
time. Keep Date handling unchanged. The selected Option 1 above is a PDF-only fallback.
Never resubmit approval to repair an attachment, and do not force the web Preview
to conceal a stale SAP PDF. Any post-approval document correction must distinguish
its failure from approval failure and must not duplicate notifications.

After the contract is confirmed, verify on a designated safe record: one approval
request, successful SAP acceptance, the same level's DATE/TIME in get_data, the
authoritative Preview PDF containing that Time, and reopening from Approvals and
Reports. Existing PDFs require a supported SAP document repair; a portal release
alone does not modify their contents.