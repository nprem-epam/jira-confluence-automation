# Jira Sprint Risk Dashboard Implementation Backlog

## Purpose

Build a manager-only React and Node.js dashboard that reads Jira Cloud sprint data and makes committed progress, completion progress, blockers, overdue issues, stale issues, and Jira API failures visible to an authorized Delivery Manager.

## Delivery assumptions

- Follow the requested phase order: Setup, Core Features, Integration, Testing, Documentation.
- Prioritize authentication and authorization, Jira integration, risk/blocker indicators, and acceptance-ready prototype validation. Azure production deployment is deferred.
- Unestimated issues are excluded from Story Points sums and counted separately.
- The prototype risk calendar uses `Asia/Kolkata`, Monday-Friday business days, and no holidays; stale cutoff and missing/invalid dates follow the approved specification.
- Jira Project `EPMCDMETST` and one selected board are the initial scope.
- The dashboard does not send notifications or poll Jira continuously.
- This release is Jira-only; Confluence is a separate future feature.
- Support up to 500 sprint issues, cursor pages of up to 100, and successful dashboard refresh P95 <= 10 seconds under normal Jira availability.
- Use the approved T002 identity/OAuth defaults; local tests use mocked providers and an in-memory secure-store fake. Tenant/app IDs and registered callback/scope values are needed before live provider testing.
- The user approved T009-T013 (local foundation) on 2026-12-29. Jira board-specific implementation remains deferred until the Jira administrator supplies the board ID and exact `Blocked`/`Done` status names.

---

## 1. Setup

### Repository and project structure
- [x] Create or confirm the backend Node.js/TypeScript project structure and package boundaries.
- [x] Create the React application structure and initial app entry point.
- [ ] Select and implement the frontend routing approach. (GitHub issue #1)(URL : https://github.com/nprem-epam/jira-confluence-automation/issues/1) 
- [x] Add backend and frontend environment-specific configuration templates.
- [x] Add `.env`-style or application configuration exclusions to source-control ignore rules.
- [x] Configure the frontend Oxlint setup.
- [ ] Configure backend formatting and linting.
- [ ] Add dependency locking or a reproducible dependency manifest for both applications.
- [x] Add initial per-application development and frontend validation scripts.
- [ ] Add complete shared scripts for installing dependencies, starting both applications, and running all tests.

### Jira and board discovery
- [ ] Identify the board name or numeric board ID for project `EPMCDMETST`.
- [ ] Record the board ID in environment configuration rather than hardcoding it.
- [x] Map Jira sprint states `active`, `future`, and `closed` to the approved UI categories; fail visibly on unknown states.
- [ ] Confirm the exact project-specific Jira status names for `Blocked` and `Done`.
- [ ] Resolve the Story Points, Epic, assignee, due-date, and updated-date field IDs from Jira metadata by approved display name; fail if missing or ambiguous.
- [x] When the board/backend source is unavailable, show a safe unavailable-source error and do not display a prior snapshot as current or stale.
- [ ] Confirm the Jira Cloud base URL and project access.
- [ ] Identify the Jira account and API permissions available for the integration.
- [ ] Confirm that OAuth 2.0 user authorization can be registered for Jira Cloud.
- [ ] Document Jira permission failures and required scopes before implementation.

### Microsoft Entra ID setup (provider values required before live testing)
- [ ] Coordinate registration of the dashboard Entra ID application with administrators.
- [ ] Configure redirect URIs for local development and approved Azure environments.
- [ ] Configure allowed users, groups, or app roles for the Delivery Manager.
- [ ] Obtain the tenant ID, application or client ID, redirect URI, and backend authority values.
- [ ] Configure the `Dashboard.Manager` app-role assignment for the selected Entra tenant.

### Jira OAuth setup (provider values required before live testing)
- [ ] Coordinate Jira OAuth 2.0 application registration with administrators.
- [ ] Configure the Jira authorization callback URL.
- [ ] Store the Jira client ID and client secret in an approved secure store.
- [ ] Configure read-only Jira scopes for the API operations selected for implementation; do not request write scopes.
- [ ] Configure hosted token storage using Key Vault/managed identity; local automated tests use the in-memory secure-store fake.

### Azure hosting setup (deferred until production scope is approved)
- [ ] Confirm the approved Azure hosting service; retain Azure App Service as the current candidate.
- [ ] Provision separate frontend and backend hosting resources or confirm the selected deployment model.
- [ ] Provision an approved secret store, preferably Azure Key Vault.
- [ ] Configure managed identity or an equivalent secure credential path for the backend.
- [ ] Configure HTTPS, allowed origins, redirect URLs, and environment variables for each Azure environment.
- [ ] Identify the deployment and secret-rotation owners.

### Data and business-rule decisions
- [x] Exclude issues without Story Points from numeric totals and report their count separately.
- [x] Use `Asia/Kolkata`, Monday-Friday business days, and no holidays for prototype risk dates; define the exact stale boundary and missing-date behavior in the specification.
- [x] Reset assignee/epic filters when the sprint changes and do not persist filter values across page reloads.
- [x] Display a missing assignee as unavailable.

---

## 2. Core Features

### Backend API foundation
- [x] Create Node.js/Express application configuration and module structure.
- [ ] Add server-side configuration for Entra ID validation and authorized roles.
- [ ] Implement a health endpoint that does not expose sensitive configuration.
- [ ] Add centralized API error handling with a Jira-access-failure response type.
- [ ] Define API response models for dashboards, sprints, issue counts, filters, risks, and API errors.
- [ ] Add structured logging that excludes tokens, secrets, and unnecessary Jira response payloads.
- [ ] Configure CORS to allow only approved frontend origins.

### Entra authentication and authorization
- [ ] Implement Entra ID authentication validation on protected backend endpoints.
- [ ] Implement server-side authorization checks for the Delivery Manager role or claim.
- [ ] Reject unauthenticated and unauthorized API requests with suitable HTTP statuses.
- [ ] Ensure protected frontend routes redirect to Entra ID sign-in.
- [ ] Hide or disable dashboard actions for a signed-in but unauthorized user.
- [ ] Prevent authorization decisions based only on frontend state.
- [ ] Add an explicit unauthorized-access view that does not expose dashboard data.

### Jira OAuth and secure data access
- [ ] Implement the Jira OAuth 2.0 authorization flow through the backend.
- [ ] Create a callback endpoint that validates state and exchanges the authorization code.
- [ ] Store access and refresh tokens only in the approved server-side secure store.
- [ ] Implement token refresh when an access token expires.
- [ ] Add a clear backend state for missing, revoked, or insufficient Jira authorization.
- [ ] Create a server-side Jira REST client for board, sprint, and issue requests.
- [ ] Never serialize Jira credentials or OAuth tokens to frontend responses.
- [ ] Never log Jira credentials or OAuth bearer tokens.

### Sprint discovery and selection
- [ ] Implement retrieval of active, upcoming, and completed sprints for the selected board.
- [ ] Map Jira sprint IDs and names into API response models.
- [ ] Expose the selected-board sprint list through the backend application API.
- [ ] Implement API validation for sprint IDs that do not belong to the selected board.
- [ ] Add a frontend sprint selector populated from the backend.
- [ ] Initialize the sprint selector with an appropriate active sprint when available.
- [ ] Handle boards or sprint lists that contain no selectable sprints.

### Jira issue retrieval
- [ ] Query Jira issue data needed for workflow status, Story Points, assignee, epic, due date, and last-updated date.
- [ ] Confirm and configure the standard Jira Story Points field.
- [ ] Implement Epic data retrieval or extraction using the Jira field configured for the project.
- [ ] Add pagination handling for Jira issue responses.
- [ ] Normalize incomplete or missing Jira fields into explicit domain values.
- [ ] Apply sprint and filter selections when retrieving or filtering issue data.
- [ ] Implement the backend refresh operation that fetches current Jira data on demand.

### Sprint status counts
- [ ] Aggregate issue counts by Jira workflow status.
- [ ] Expose status-name and issue-count pairs through the backend API.
- [ ] Render status counts in the React dashboard.
- [ ] Preserve Jira workflow status names in the display.
- [ ] Add an empty-state view when the selected sprint contains no issues.

### Sprint points and velocity
- [ ] Calculate committed Story Points for all issues in the selected sprint.
- [ ] Calculate completed Story Points for issues in the Jira `Done` workflow status.
- [ ] Display committed and completed totals separately.
- [ ] Display overall Sprint progress as completed points versus committed points.
- [ ] Apply the selected assignee and epic filters consistently to point totals.
- [ ] Implement the product-owner decision for issues with no Story Points estimate.
- [ ] Label unestimated work clearly when the selected estimate policy is not a numeric contribution.

### Filters
- [ ] Implement a sprint filter in the frontend.
- [ ] Implement an assignee filter using assignee identities and display names.
- [ ] Implement an epic filter using epics present in the selected sprint or board scope.
- [ ] Send sprint, assignee, and epic selections to the backend or apply approved client filtering.
- [ ] Reset dependent filter values where appropriate when the sprint changes.
- [ ] Handle assignees or epics that have no issues in the selected sprint.
- [x] Reset assignee/epic filters when the sprint changes; do not persist them across page reloads.

### Risk and blocker indicators
- [ ] Identify issues whose Jira status is exactly `Blocked`.
- [ ] Identify issues whose due date is before the current `Asia/Kolkata` date and whose status is not mapped to `Done`; missing/invalid due dates are not overdue.
- [ ] Identify stale issues after three subsequent Monday-Friday business days have fully elapsed in `Asia/Kolkata`; missing/invalid update dates are not stale.
- [ ] Implement the approved prototype stale-date calculation and boundary tests.
- [ ] Calculate stale, overdue, and blocked risk types independently so an issue can match more than one rule.
- [ ] Add risk metadata to issue API responses.
- [ ] Highlight blocked, overdue, and stale issues visually in the dashboard.
- [ ] Provide an issue list or issue-detail view that identifies each matching Jira issue by key and summary.
- [ ] Avoid any notification, email, webhook, or alert delivery behavior.

### Frontend dashboard experience
- [ ] Create the authenticated dashboard page and application navigation.
- [ ] Create a sprint summary section for issue counts and workflow statuses.
- [ ] Create a committed-versus-completed Story Points section.
- [ ] Create a visible risk and blocker summary with counts.
- [ ] Create a filter control area for sprint, assignee, and epic.
- [ ] Add loading, empty, partially unavailable, and error states.
- [ ] Make dashboard controls and risk indicators keyboard accessible.
- [ ] Add clear labels for date, point, status, assignee, epic, and sprint values.

### Refresh behavior
- [ ] Refresh Jira-derived dashboard data when the page loads.
- [ ] Refresh Jira-derived dashboard data when the selected sprint changes.
- [ ] Refresh Jira-derived dashboard data when assignee or epic filters change.
- [ ] Debounce or otherwise avoid duplicate requests during rapid filter changes.
- [ ] Do not implement continuous or timed polling.
- [ ] Provide a manual refresh action if appropriate for the dashboard UX.
- [ ] Prevent stale API responses from overwriting a newer sprint or filter selection.

---

## 3. Integration

### Frontend-backend contract
- [ ] Define and document the application API endpoints and JSON models.
- [ ] Integrate the React dashboard with the protected Node.js API.
- [ ] Centralize frontend API requests and authorization handling.
- [ ] Add consistent handling for 401 unauthorized and 403 forbidden responses.
- [ ] Map backend Jira authorization and permission failures to visible frontend errors.
- [ ] Ensure API failures prevent the dashboard from presenting stale or incomplete data as current.

### Jira API integration
- [ ] Complete end-to-end Jira board discovery for project `EPMCDMETST`.
- [ ] Load the board sprint list through Jira Cloud REST API.
- [ ] Load sprint issues through Jira Cloud REST API.
- [ ] Verify standard Story Points field values and Jira field IDs.
- [ ] Verify assignee, epic, due date, status, and last-updated field mappings.
- [ ] Handle Jira pagination and rate-limit or timeout responses.
- [ ] Add an integration-level Jira error model that distinguishes authentication, authorization, and service errors.
- [ ] Validate sample responses against active, upcoming, and completed sprints.

### Azure integration (deferred until production scope is approved)
- [ ] Deploy the backend to the approved Azure environment.
- [ ] Deploy the frontend to the approved Azure environment.
- [ ] Configure Entra ID redirect and sign-out URLs for Azure.
- [ ] Configure Jira OAuth callback URLs for Azure.
- [ ] Mount or reference Azure Key Vault secrets through approved application configuration.
- [ ] Configure HTTPS, DNS, and application health checks.
- [ ] Configure application logging and any approved monitoring service.
- [ ] Verify secret and token access using managed identity or the selected secure credential mechanism.

### End-to-end workflow
- [ ] Verify Entra sign-in from the deployed frontend through the deployed backend.
- [ ] Verify unauthorized Entra users cannot reach dashboard data.
- [ ] Verify Jira OAuth consent and callback from the deployed environment.
- [ ] Verify sprint selection and filters update dashboard data end to end.
- [ ] Verify status counts and committed/completed points end to end.
- [ ] Verify blocked, overdue, and stale issue indicators end to end.
- [ ] Verify Jira API errors appear visibly and are never rendered as successful or complete data.

---

## 4. Testing

### Backend unit tests
- [ ] Test server-side Entra role or claim authorization.
- [ ] Test protected API rejection for missing authentication.
- [ ] Test protected API rejection for unauthorized users.
- [ ] Test sprint-response and issue-response model mapping.
- [ ] Test issue counts grouped by Jira workflow status.
- [ ] Test committed Story Points aggregation.
- [ ] Test completed Story Points aggregation.
- [ ] Test missing Story Points behavior after the product-owner decision is implemented.
- [ ] Test blocked, overdue, and stale issue classification.
- [ ] Test stale-date calculations across weekends under the approved no-holidays prototype calendar.
- [ ] Test assignee and epic filtering.
- [ ] Test Jira pagination and API error mapping.
- [ ] Test OAuth callback state validation and missing or revoked authorization states.

### Frontend unit tests
- [ ] Test sprint selector rendering and selection behavior.
- [ ] Test assignee and epic filter rendering and changes.
- [ ] Test status count rendering.
- [ ] Test committed and completed Story Points rendering.
- [ ] Test visual risk/blocker indicators.
- [ ] Test loading, empty, unauthorized, and error states.
- [ ] Test prevention of stale asynchronous responses overwriting newer selections.
- [ ] Test refresh behavior on page load and selection changes.

### Integration and contract tests
- [ ] Test React-to-Node.js protected API calls.
- [ ] Test the Jira REST client against mocked Jira responses.
- [ ] Test OAuth token exchange and refresh flows with mocked providers.
- [ ] Validate frontend API contracts against backend response models.
- [ ] Test API behavior when Jira credentials are missing or invalid.
- [ ] Test API behavior when Jira permissions are insufficient.
- [ ] Test API behavior when Jira is unavailable or returns partial results.
- [ ] Verify no credentials or tokens are exposed in frontend payloads or logs.

### Security testing
- [ ] Confirm backend authorization cannot be bypassed by direct API calls.
- [ ] Confirm unauthorized users receive no Jira or dashboard data.
- [ ] Confirm CORS rejects unapproved origins.
- [ ] Confirm secure-store values are not in source control or browser configuration.
- [ ] Confirm OAuth state and callback validation prevent cross-site callback misuse.
- [ ] Confirm logs redact sensitive Jira and authentication values.
- [ ] Run dependency and secret scanning available in the project or CI environment.

### End-to-end acceptance tests
- [ ] Verify a manager can sign in with Microsoft Entra ID.
- [ ] Verify unauthorized users cannot access the dashboard.
- [ ] Verify the manager can select active, upcoming, and completed sprints.
- [ ] Verify the manager can filter issues by assignee and epic.
- [ ] Verify issue counts are grouped by Jira workflow status.
- [ ] Verify committed and completed Story Points are displayed separately.
- [ ] Verify blocked issues are highlighted and identifiable by issue key.
- [ ] Verify overdue issues are highlighted and identifiable by issue key.
- [ ] Verify stale issues follow the approved `Asia/Kolkata`, Monday-Friday/no-holidays rule and exact three-day boundary.
- [ ] Verify refresh occurs on page load and on sprint or filter changes.
- [ ] Verify Jira API errors are visible and incomplete data is not presented as current.
- [ ] Verify no notifications or automated alerts are sent.

### Accessibility and usability testing
- [ ] Run keyboard-navigation checks across dashboard controls.
- [ ] Verify risk indicators are not communicated by color alone.
- [ ] Check status, point, and risk labels for clarity.
- [ ] Verify dashboard layouts remain usable at supported viewport sizes.
- [ ] Obtain manager feedback on the initial dashboard workflow.

---

## 5. Documentation

### Technical documentation
- [ ] Document backend module and package structure.
- [ ] Document frontend route and component structure.
- [ ] Document application API endpoints, request parameters, and response models.
- [ ] Document Jira OAuth 2.0 authorization and token lifecycle.
- [ ] Document Entra ID authentication and manager authorization requirements.
- [ ] Document the selected board and project configuration.
- [ ] Document Jira field mappings, including Story Points and Epic fields.
- [ ] Document sprint, assignee, and epic filtering behavior.
- [ ] Document refresh behavior and the decision not to poll continuously.

### Security and operations documentation
- [ ] Document approved secret-store setup and required Key Vault secrets.
- [ ] Document local secure configuration without exposing real secrets.
- [ ] Document Azure App Service or approved-host deployment steps.
- [ ] Document managed identity and credential configuration.
- [ ] Document log redaction and operational support procedures.
- [ ] Document Jira authorization, permissions, and API failure troubleshooting.
- [ ] Document Entra application registration and authorized-user configuration.
- [ ] Document OAuth callback URLs and environment-specific configuration.
- [ ] Document secret rotation and Jira token revocation procedures.

### Business rules documentation
- [x] Document the blocked rule using the configured Jira `Blocked` mapping; unknown statuses are not blocked.
- [x] Document the overdue rule: due date before the current `Asia/Kolkata` date and status not mapped to `Done`; missing/invalid due dates are not overdue.
- [x] Document the stale rule: after three subsequent Monday-Friday business days have fully elapsed in `Asia/Kolkata`, with no holidays; missing/invalid update dates are not stale.
- [x] Document the prototype stale-date rule: Asia/Kolkata, Monday-Friday, no holidays, and stale at the start of the business day after three subsequent business days fully elapse.
- [x] Document committed versus completed Story Points calculations.
- [x] Document the decision to exclude unestimated issues from numeric sums and count them separately.
- [x] Document timezone and date-comparison conventions.

### User and delivery documentation
- [ ] Create concise setup and sign-in instructions for the Delivery Manager.
- [ ] Create instructions for selecting sprints and applying assignee and epic filters.
- [ ] Explain status counts, Story Points, and risk indicators.
- [ ] Explain visible Jira authorization and API error states.
- [ ] Add a runbook for deployment and rollback.
- [ ] Add a feature-completion checklist tied to the acceptance criteria.
- [ ] Record remaining open decisions and their owners.

## Open decisions to close before or during delivery

- [ ] Board name or ID for project `EPMCDMETST`.
- [ ] Jira site-specific status/field mappings and board configuration.
- [ ] Jira and Entra application registration approvals.
- [ ] Jira OAuth scope and token-persistence requirements.
- [ ] Production hosting, monitoring, backup, and recovery approvals.

## Progress updates

### 2026-12-20

- Created the initial Spring Boot backend and React/Vite frontend project structures.
- Added local environment templates and ignore rules for local configuration and secrets.
- Added the backend `/api/health` endpoint and initial npm scripts.
- Installed frontend dependencies and generated `frontend/package-lock.json`.
- Verified the frontend production build and Oxlint; both passed.
- Backend build and tests have not been run because Java is unavailable in the current environment.
- Committed the initial project setup as `bffc315` (`Set up Jira dashboard project structure`).
- No Jira, Entra ID, or Azure registrations/configuration have been completed; related setup tasks remain open.

### 2026-12-27

- Changed the planned backend from Spring Boot to Node.js/TypeScript/Express.
- Replaced the Spring Boot source with an empty backend skeleton; implementation, dependency installation, and backend build validation remain pending.
