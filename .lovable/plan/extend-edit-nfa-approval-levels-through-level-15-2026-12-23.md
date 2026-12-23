# Extend Edit NFA approval levels through Level 15

## Confirmed current state
- The Edit NFA desktop table in the supplied screenshot generates only L1–L6 from a hardcoded six-item list.
- Each level already displays SAP's `APPRn` approver and `STATn` status values, with a dash when both are empty.
- The SAP response type and normalization already preserve fields through `APPR15` and `STAT15`; the Edit NFA request returns SAP row data without reducing it to six levels.
- Approval Chain configuration already supports a maximum of 15 levels.

## Implementation
1. Change only the Edit NFA desktop table's level list to generate L1 through L15, using the existing approval-level maximum rather than introducing a second limit.
2. Reuse the current cell mapping for every level: `APPR7`/`STAT7` through `APPR15`/`STAT15`, preserving existing status colors and empty-value dashes.
3. Make loading and empty-state row spans follow the actual table column count so they continue covering the full table after the nine added columns.
4. Leave the API request and response handling, record selection, search, mobile cards, Refresh, Upload, Attached Docs, Preview, Edit, permissions, validations, and all approval workflows unchanged. Do not expand other screens as part of this request.

## Verification
- Use a controlled Edit NFA response containing distinct approver/status values at Levels 6–15; confirm all fifteen headings appear in order and every value appears under its matching level.
- Confirm empty levels still show dashes, wider content remains reachable through the existing table scrolling, and record selection still works at desktop and the current preview size.
- Run the existing regression suite and confirm compilation is clean; no live SAP approval or update action will be performed.

## Technical scope
- Primary change: `src/routes/_authed.nfa.my.tsx`.
- No database, SAP endpoint, payload, middleware, validation, or workflow changes are needed.
