# Remove the Approved badge from notification emails

## Scope
Remove only the blue “Approved” badge beneath the greeting shown in the screenshot. Keep approval wording in the email heading, explanatory sentence, and Action details unchanged.

## Changes
In `src/lib/workflow-mail.server.ts`, update `renderWorkflowMailHtml` so the standalone status badge paragraph is omitted when its label is “Approved”. Preserve badges for other statuses, including rejection and clarification.

Do not change recipients, subjects, SMTP settings, email logging, SAP actions, approval status, or workflow behavior.

## Verification
- Check an approval email renders without the standalone “Approved” badge and retains the greeting and record details.
- Check other notification types retain their existing content and status badges.
- Run relevant existing email tests and check the build results.

## Deployment
Deploy the updated web application to Quality using the existing release process. No database migration or middleware change is needed for this template-only change.
