# Remove only the global API spinner

## Scope
Remove the centered, blocking API-loading spinner. Keep the latest Final Approval submission-Time change and all other existing functionality unchanged.

## Confirmed current setup
The root screen wraps the app in `ApiLoadingBoundary`. This boundary installs request tracking and displays a full-screen spinner that blocks pointer and keyboard interactions during API requests.

## Implementation
1. Remove only the `ApiLoadingBoundary` import and wrapper from the root screen, leaving its existing providers and content intact. This disconnects the global spinner, its blocking behavior, and its request tracking without altering API calls.
2. Preserve existing screen-level loading indicators, button states, validations, SAP payloads, Date handling, and the latest Final Approval Time change. Leave unused spinner helper files alone to minimize scope.
3. Check compilation, run existing regression tests covering Final Approval Time, and verify that an API request no longer displays the global blocking spinner.

## Technical scope
Only the root spinner integration needs an application-code change. No SAP, middleware, data, or approval workflow changes are planned.
