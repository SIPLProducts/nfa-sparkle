# Convert Report status filters to single-select radio buttons

## Confirmed current state
- The Report screen shows five Status options: In Process, Completed, Rejected, Back to Initiator, and Requested Clarification.
- They are independent checkboxes, so multiple options can currently be selected together.
- Each option maps to its existing SAP filter field: `r_proc`, `r_comp`, `r_reje`, `r_init`, or `r_clar`, using `X` when selected and an empty value otherwise.
- Execute, Reset, Export CSV, and record actions are separate buttons and are outside this change.

## Implementation
1. Replace only the five Status checkboxes with the project's existing radio-group controls, keeping the same labels, order, spacing, and responsive wrapping.
2. Make selection atomic: choosing one status sets its existing filter field to `X` and clears the other four, so only one status can be selected at a time.
3. Start with no status selected as today, and keep Reset clearing all status selections along with the other filters.
4. Preserve every filter name and value sent to the Reports API, Admin/other-role User ID behavior, Execute and Reset behavior, results, export, record selection, and all other Report functionality.

## Verification
- Add a focused regression test proving that each status selection leaves exactly its own field set to `X` and clears the other four.
- In the running Report screen, confirm only one radio is selected after switching among all five options, Reset clears the selection, and the other filters retain their values.
- Confirm Execute sends the same Reports payload shape with only the chosen status flag set; run the existing test suite and confirm compilation is clean. No live SAP workflow action is needed.

## Technical scope
- Primary change: `src/routes/_authed.report.tsx`.
- Add only a small frontend status-selection helper and focused test if needed to verify the single-selection rule.
- No API endpoint, SAP mapping, database, middleware, validation, or workflow changes.
