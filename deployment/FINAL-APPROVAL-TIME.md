# Final Approval Time investigation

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

The portal builds the final PDF before submitting the approval. Its PDF generator
reads and merges the existing approval flow, then stamps a missing acting Date.
It deliberately does not invent a missing acting Time. The action sends that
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

Use SAP's committed Time, not a browser-clock guess. Keep Date handling unchanged.
Never resubmit approval to repair an attachment, and do not force the web Preview
to conceal a stale SAP PDF. Any post-approval document correction must distinguish
its failure from approval failure and must not duplicate notifications.

After the contract is confirmed, verify on a designated safe record: one approval
request, successful SAP acceptance, the same level's DATE/TIME in get_data, the
authoritative Preview PDF containing that Time, and reopening from Approvals and
Reports. Existing PDFs require a supported SAP document repair; a portal release
alone does not modify their contents.