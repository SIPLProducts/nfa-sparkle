# Email Action Date: 24-hour time

## Confirmed current behavior
The shared workflow email template displays Action Date in IST with a 12-hour time and no seconds. Approval, final approval, rejection, send-back, and clarification notifications use this template. The timestamp currently comes from the server when the notification is prepared, not from a SAP action-time field.

## Change
Update only the shared Action Date display:
- Keep the existing date format and Asia/Kolkata timezone unchanged.
- Show time as zero-padded `HH:mm:ss`, with no AM/PM and midnight as `00:00:00`.
- Retain the existing `(IST)` label.
- Use the same timestamp source; do not invent seconds or substitute another action's time.

Example: `17 Dec 2026, 17:20:00 (IST)` for a timestamp whose seconds are zero.

All notification variants with Action Date receive the same formatting. Emails without Action Date remain unchanged. Previously delivered emails are not modified.

## Technical scope
In `renderWorkflowMailHtml`, retain the date options and explicitly use `hourCycle: "h23"`, `hour: "2-digit"`, `minute: "2-digit"`, and `second: "2-digit"` instead of `hour12: true`.

Do not change SAP payloads, endpoints, timestamp acquisition, recipients, subjects, logos, links, sending behavior, approval handling, Date handling, the latest Final Approval PDF Time change, or the removed global spinner.

## Verification
Add focused regression checks in the existing workflow email tests for:
- All five notification variants using the same Action Date format.
- Afternoon, single-digit hours, and midnight, including nonzero seconds.
- IST date rollover and unchanged date text.
- Absence of AM/PM in Action Date.

Run the email regression tests and the full test suite, check compilation, and inspect a controlled email rendering without sending a real workflow email or triggering SAP actions. Live email delivery is not required for this display-only change.

## Timestamp limitation
This change formats the existing server notification timestamp accurately. It does not make it identical to SAP's stored action time; changing the timestamp source would be separate work.
