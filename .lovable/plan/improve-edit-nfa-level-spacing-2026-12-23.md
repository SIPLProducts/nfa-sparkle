# Improve Edit NFA level spacing

## Scope
Adjust only the appearance of the L1–L15 columns on the Edit NFA screen shown in the screenshot.

## Confirmed current layout
The desktop table renders all fifteen levels, but level headers and cells use the same generic horizontal spacing as the other columns, without a dedicated minimum width. The table already has its own horizontal and vertical scrolling area. Smaller screens use a separate card list.

## Changes
1. Give every level column a consistent minimum width of approximately 140px and more horizontal breathing room, applying matching spacing to its header and cells.
2. Keep headers and approver details consistently left-aligned. Keep each status beneath its approver, with a small clear gap; let longer names expand their column rather than collide with adjacent levels.
3. Retain horizontal scrolling inside the table so L1–L15 stay readable on narrower desktop and tablet screens without widening the whole page. Preserve the existing phone card layout and sticky table header.
4. Leave record selection, search, buttons, SAP fields, status labels, validations, API requests, approval functionality and the latest changes untouched.

## Technical details
Limit the edit to the table presentation in `src/routes/_authed.nfa.my.tsx`. Allow the local header helper to accept a class override so level-only spacing does not change unrelated columns. Apply equivalent width and spacing rules to each generated level header and cell; preserve the existing `APPRn`/`STATn` mapping and empty-value dashes.

## Verification
- Check compilation and run the existing regression tests.
- Check populated and empty level columns, long approver names, header alignment and horizontal scrolling at desktop and narrower widths.
- Confirm phone cards, record selection and existing action controls remain unchanged.
- Use an available signed-in preview session for the visual check. If unavailable, report that limitation without creating a test account unless authorized.
