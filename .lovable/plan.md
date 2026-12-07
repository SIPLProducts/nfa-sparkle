# Rename "Budgeted" to "Workflow"

In Create NFA → Approver Selection, change the radio button label text from "Budgeted" to "Workflow".

## Technical details
- `src/routes/_authed.nfa.new.tsx` line 548: `<span>Budgeted</span>` → `<span>Workflow</span>`.
- Display text only; internal mode values, payloads, validations, approver fetching and search stay unchanged. "Non Budgeted (Deviation)" unchanged.
