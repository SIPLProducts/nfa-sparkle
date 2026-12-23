# Tighten Edit NFA level spacing

## Confirmed current layout
The L1–L15 headers and cells currently have a 140px minimum width and 20px horizontal spacing on each side. Created still uses its original header and cell styling. The screenshot shows excessive space between the level values.

## Changes
1. Reduce only the level columns from a 140px minimum width to approximately 90px, and reduce their horizontal spacing from 20px to the original 12px on each side.
2. Apply identical spacing to each level heading and its values so all fifteen levels remain left-aligned. Keep approver names and their status badges aligned, and allow longer content to expand naturally instead of overlapping.
3. Leave Created unchanged: preserve its existing date format, font size, cell spacing and content-driven width. Do not apply a new width or global table-sizing rule to Created or any other field.
4. Preserve the existing table scrolling, sticky header, phone cards, row selection and buttons. No API, validation, filter or approval changes.

## Technical scope
Change only the level-specific classes in `src/routes/_authed.nfa.my.tsx`. Leave the shared header/cell defaults and all non-level columns untouched.

## Verification
- Check compilation and the existing regression tests.
- Check header/value alignment, compact empty levels, populated levels and long approver names at desktop and narrower widths.
- Confirm Created remains fully readable with its original styling and that scrolling stays inside the table.
- Use the owner's signed-in preview session if available. If unavailable, report the visual check as pending; do not create a test account without authorization.
