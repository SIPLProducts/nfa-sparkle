# Email review sentence

## Confirmed current behavior
The shared workflow email template displays “You can review this NFA in the Anumati Portal.” with “Anumati Portal” linked when an application URL exists. The Open Application button is separate and appears for approval notifications with a valid application URL.

## Change
Replace the existing review paragraph with exactly:

“You can review this NFA by clicking the Open Application button below.”

Render it as plain paragraph text, without a hyperlink, preserving the paragraph’s current styling and position.

Leave the existing Open Application button completely unchanged: label, styling, position, visibility conditions, destination, exact-record selection and sign-in behavior. Do not add buttons to notification types that currently lack one.

## Technical scope
- Edit only the review paragraph in `src/lib/workflow-mail.server.ts`.
- Preserve the separate button markup and all sending, recipient, date/time, API and approval logic.
- Add focused email-rendering checks in the existing email tests for the exact sentence, no link inside that paragraph, and the unchanged button URL and visibility.
- Run the relevant email tests and review compilation results. Check a locally rendered email without sending a real email or performing an SAP action.

## Acceptance criteria
- The old sentence and its inline hyperlink are absent from the HTML notification.
- The replacement sentence matches the requested wording exactly and is not clickable.
- The existing button remains below it and points to the same application URL.
- Other email content and workflow behavior remain unchanged.
