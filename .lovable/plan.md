# Email notification caption

Change the shared email footer caption from **eNFA Workflow Notification** to **Anumati Workflow Notification**, matching the supplied screenshot and requested capitalization.

## Scope

- Replace only `eNFA` in this caption.
- Keep “Regards,”, the Anumati signature, header, body, subjects, copyright, styling, recipients, and SAP mappings unchanged.
- Apply the caption consistently across workflow notification variants through the shared email template.

## Technical details

- Update the caption in `renderWorkflowMailHtml` in `src/lib/workflow-mail.server.ts`.
- Keep existing email tests and sending logic unchanged unless a test explicitly expects the old caption.
- No database migration or middleware change is required.

## Verification

- Render each workflow notification variant and confirm it contains **Anumati Workflow Notification**, not the old caption.
- Run the existing email regression checks and review the latest build result.
- Deployment is required before newly sent Quality or Production emails show the updated caption; previously delivered emails will remain unchanged.
