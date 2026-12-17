# Keep each Create ENFA attachment’s own content

## Finding to verify first

The current Create ENFA screen stores the selected files as separate browser `File` objects, converts each one with its own reader, and pairs it with that file’s name. The existing payload builder and server forwarding preserve the file array.

Reproduce the problem with at least two small files that have different names and visibly different contents. Inspect the intercepted `/api/public/enfa-create` request before anything is sent to SAP and compare every `create.file` entry with its original file.

- If the browser request contains duplicated content, fix the exact client-side selection/conversion step responsible.
- If the browser request already contains the correct distinct content, leave the web payload unchanged and identify the downstream SAP handling point instead of changing working API mappings.

## Implementation

- Keep one independent attachment record per selected file, with its filename and content permanently associated with that same file.
- Correct any shared state, reused reader result, stale entry, or index-based association found by the reproduction, without changing the existing attachment section’s behavior or appearance.
- Preserve the existing `{ create: { file: [{ file_name, file }] } }` structure, entry order, Base64 encoding, 20 MB validation, removal behavior, submit/reset behavior, and all approver and NFA fields.
- Do not change SAP endpoints, server integrations, middleware, database migrations, validations, or unrelated screens.

## Regression coverage

- Add a focused test using two or more files with different contents; assert that every generated attachment retains its own filename and exact encoded content and that no two entries accidentally share content.
- Cover selecting files in separate upload actions, removing one entry, and submitting the remaining entries in their existing order.
- Run the focused attachment/payload tests and the existing Create ENFA tests.

## Browser verification

On Create ENFA, select two different test files and intercept submission without creating a real SAP record. Confirm that the displayed filenames and outgoing request contents match their respective files, then confirm removal and form reset still work. Check the build result after the final change; live SAP storage verification requires deployment and a real Create ENFA submission.
