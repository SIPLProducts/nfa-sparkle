# Preserve Word formatting in Detailed Description

## Goal
Fix alignment when copying and pasting Word content into Detailed Description, preserving formatting, spacing, bullets, numbering, indentation and text alignment as closely as the browser editor supports. Keep existing functionality and the surrounding screen layout unchanged.

## Confirmed findings
- Detailed Description uses the shared `RichTextEditor`, including Create NFA, record editing and editable Print Forms.
- The paste cleaner in `src/lib/paste-html.ts` removes paragraph margins, indentation, line spacing, font sizes, list metadata and Word classes. It also removes Word comments before interpreting their list markers.
- The editor currently supports paragraph alignment and font size, but does not register paragraph spacing or indentation attributes. Keeping those styles in pasted HTML alone would therefore not preserve them through editing and saving.
- Read-only descriptions use `RichTextView` and shared `.rich-content` styles. Portal-generated Print Forms also use this view.
- The supplied screenshot shows separated numbered text and large gaps. The precise original Word layout cannot be reconstructed from this screenshot alone.

## Implementation
1. **Normalize Word clipboard HTML before removing Office markup.**
   - Interpret Word list metadata and marker spans before cleanup, producing proper bulleted or numbered lists with nesting, starting numbers and continuation indentation.
   - Preserve meaningful empty paragraphs, explicit line breaks, repeated spaces and tabs without indiscriminately trimming whitespace or creating extra blank paragraphs.
   - Translate supported Word formatting into standard, validated browser styles: paragraph alignment, left/right indentation, hanging/first-line indentation, paragraph spacing, line spacing and supported inline font formatting.
   - Resolve relevant Word class-based formatting from clipboard styles when supplied, then remove Office-only metadata and unsafe markup.
   - Leave ordinary HTML, existing tables, links and image paste/drop behavior intact.
2. **Preserve formatting through editor round trips.**
   - Add narrowly scoped editor attributes/extensions for the normalized paragraph and list formatting that the current editor schema does not retain.
   - Keep current toolbar controls, undo/redo, typing, validation and save behavior unchanged.
   - Apply preservation when formatted HTML is reopened, not only on the initial paste.
3. **Keep saved descriptions consistent.**
   - Update shared rich-content rendering only where necessary so supported spacing, indentation and list numbering display consistently in the editor and read-only web Print Forms.
   - Preserve HTML sanitization and prevent pasted styling from altering the surrounding application.
   - Keep SAP payload mappings, permissions, workflows, email behavior, existing stored SAP PDFs and document storage unchanged. Existing descriptions with already-discarded formatting cannot have that formatting recovered automatically.
4. **Verify before completion.**
   - Add focused regression tests for Word numbered and bulleted lists, nested lists, continuation paragraphs, hanging indentation, centered/right/justified text, paragraph spacing, repeated spaces/tabs and empty paragraphs.
   - Test paste → editor HTML → reopen preservation, plus ordinary HTML and unsafe markup cleanup.
   - Exercise the actual shared editor in Chromium using representative Word clipboard HTML, checking rendered alignment and spacing, toolbar editing and undo/redo. Check the read-only display of the resulting HTML without submitting live SAP actions.
   - Run the relevant existing tests and review the latest build checks.

## Technical scope
Primary changes: `src/lib/paste-html.ts`, `src/components/RichTextEditor.tsx`, shared rich-text extensions and focused tests; `src/styles.css` and `src/components/RichTextView.tsx` only if necessary for consistent display. No database, SAP endpoint, payload or middleware changes are planned.

## Limits
Word page layout features such as floating objects, page breaks and proprietary tab stops may not reproduce exactly in a web editor. Preserve supported text formatting rather than flattening the content or importing Word page dimensions. If the supplied example still differs, compare against the actual Word document or its clipboard HTML to identify the remaining unsupported formatting.
