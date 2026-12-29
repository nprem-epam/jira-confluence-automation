# Feature Specification: Jira Sprint Risk Dashboard

**Feature Branch**: `Not assigned`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User request based on `project_spec.md` for a manager-only Jira sprint dashboard.

## Summary

Provide a Delivery Manager with a clear view of sprint status, committed and completed Story Points, and delivery risks for Jira Cloud project `EPMCDMETST`. The manager can select a sprint and filter its issues, then identify blocked, overdue, and stale work. The dashboard reads current Jira data when opened or when its selections change and communicates authorization or Jira failures without presenting incomplete data as current.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in and access the manager dashboard (Priority: P1)

As the Delivery Manager, I want to sign in securely and access the dashboard only when authorized, so that sprint and issue information is limited to the intended user.

**Why this priority**: The dashboard contains project delivery information and must not expose it to unauthorized users.

**Independent Test**: Exercise sign-in and protected dashboard access with an authorized manager, an unauthenticated visitor, and an authenticated user without manager authorization. Confirm only the authorized manager can view dashboard data.

**Acceptance Scenarios**:

1. **Given** an authorized Delivery Manager, **When** they sign in with Microsoft Entra ID, **Then** they can access the dashboard.
2. **Given** an unauthenticated visitor, **When** they request dashboard data, **Then** they are required to authenticate and receive no protected data.
3. **Given** an authenticated user who is not authorized as a manager, **When** they request dashboard data directly, **Then** access is denied and no protected data is returned.
4. **Given** a manager without a valid Jira authorization, **When** Jira data is needed, **Then** the dashboard clearly requests or reports the required Jira authorization and does not display fabricated or incomplete data as current.

### User Story 2 - Select a sprint and review its status and progress (Priority: P1)

As the Delivery Manager, I want to select an active, upcoming, or completed sprint from the project board and review its status and progress, so that I can understand the work in that sprint.

**Why this priority**: Sprint status and progress are the dashboard's primary purpose.

**Independent Test**: With a manager-authorized session and representative Jira sprint and issue data, select each supported sprint category and compare the displayed status counts and point totals with the source data.

**Acceptance Scenarios**:

1. **Given** the selected board has active, upcoming, and completed sprints, **When** the manager opens the sprint selector, **Then** each category's available sprints can be selected.
2. **Given** a sprint is selected, **When** its data is displayed, **Then** issues are grouped by their Jira workflow status and each group shows an issue count.
3. **Given** a sprint is selected, **When** its progress is displayed, **Then** the view shows issue counts and Story Points for sprint progress.
4. **Given** the selected sprint has issues with Story Points, **When** the progress summary is displayed, **Then** committed and completed points are shown separately; completed points are the estimates on selected-sprint issues whose configured Jira status maps to `Done`.
5. **Given** the selected board has no selectable sprints, **When** the manager opens the sprint selector, **Then** the dashboard displays a clear empty state.

### User Story 3 - Filter sprint issues (Priority: P2)

As the Delivery Manager, I want to filter sprint data by assignee and epic, so that I can focus on the work owned by a person or associated with an epic.

**Why this priority**: Filters help the manager inspect risks and progress at a useful level without changing the project's Jira data.

**Independent Test**: Select a sprint with issues assigned to multiple people and epics, apply each filter independently and together, and verify only matching issues and corresponding summaries are shown.

**Acceptance Scenarios**:

1. **Given** a sprint with issues assigned to multiple people, **When** the manager selects an assignee, **Then** issue details and applicable summary values reflect only that assignee's issues.
2. **Given** a sprint with issues belonging to multiple epics, **When** the manager selects an epic, **Then** issue details and applicable summary values reflect only that epic's issues.
3. **Given** both assignee and epic filters are selected, **When** the dashboard updates, **Then** only issues matching both selections are included.
4. **Given** a sprint or filter selection changes, **When** refreshed data is displayed, **Then** values from the previous selection are not presented as if they belonged to the new selection.

### User Story 4 - Identify blocked, overdue, and stale issues (Priority: P1)

As the Delivery Manager, I want risk indicators to identify blocked, overdue, and stale issues, so that I can investigate potential delivery problems early.

**Why this priority**: Early visibility into blockers and aging work is a primary outcome of the dashboard.

**Independent Test**: Use representative issues that meet and do not meet each risk rule, including an issue that matches multiple rules, and verify each risk label and issue identity.

**Acceptance Scenarios**:

1. **Given** an issue whose Jira status is exactly `Blocked`, **When** the risk view is displayed, **Then** the issue is identified as blocked.
2. **Given** an issue with a due date before the current date and a status other than `Done`, **When** the risk view is displayed, **Then** the issue is identified as overdue.
3. **Given** an issue that has not been updated for three business days, **When** the risk view is displayed, **Then** the issue is identified as stale according to the agreed business-day calendar.
4. **Given** an issue meets more than one risk rule, **When** the risk view is displayed, **Then** all applicable risk indicators are shown for that issue.
5. **Given** a risk indicator is shown, **When** the manager identifies the affected issue, **Then** the issue key and summary are available.
6. **Given** no issues meet a risk rule, **When** the risk view is displayed, **Then** the dashboard communicates that there are no matching issues rather than implying data is unavailable.

### User Story 5 - See current data and clear integration failures (Priority: P1)

As the Delivery Manager, I want data to refresh when I open the page or change a sprint or filter, and I want Jira failures explained clearly, so that I can distinguish current results from unavailable data.

**Why this priority**: Risk decisions depend on current Jira information, and silent failures could mislead the manager.

**Independent Test**: Observe Jira data requests on page load and after sprint and filter changes; simulate authorization, permission, timeout, rate-limit, and service failures and verify visible error states with no misleading success view.

**Acceptance Scenarios**:

1. **Given** a manager opens the dashboard, **When** the page loads, **Then** the dashboard requests current data for the selected context.
2. **Given** the manager changes the selected sprint, assignee, or epic, **When** the selection changes, **Then** the dashboard refreshes the relevant Jira-derived data.
3. **Given** the dashboard is open without user interaction, **When** time passes, **Then** it does not continuously poll Jira.
4. **Given** Jira rejects authorization or permissions, **When** a required request fails, **Then** a clear authorization or permission error is shown and incomplete data is not labeled current.
5. **Given** Jira is unavailable, rate-limited, or returns an error, **When** a required request fails, **Then** the dashboard shows a clear failure state and does not represent the request as successful.
6. **Given** a refresh is pending, **When** the manager changes the selection again, **Then** an older response does not overwrite the result for the latest selection.

### Edge Cases

- The selected board cannot be identified, is unavailable, or contains no sprints.
- A selected sprint contains no issues.
- An issue has no assignee, epic, due date, or Story Points estimate.
- Jira returns a partial result, a page of issues is unavailable, or a required field is missing.
- An issue's status differs only in capitalization or display text from the exact status values used by the risk rules.
- A due date falls on the current date or has a timezone boundary near the current date.
- The Jira updated timestamp is missing or invalid.
- The manager's Entra ID authorization is valid but their Jira access is revoked or insufficient.
- Several requests overlap because the manager changes sprint or filters before a previous request completes.
- The same issue satisfies multiple risk conditions.

## Application API *(proposed contract)*

The browser communicates only with the application API. Jira REST requests and Jira credentials remain on the server. All routes require a validated Entra ID session except the OAuth callback, which MUST validate the state from a previously initiated authorization flow. Dashboard-data endpoints additionally require manager authorization and a valid Jira authorization when Jira data is needed. `GET /session` may report the access state to any authenticated user without returning dashboard data.

All routes use the `/api/v1` prefix.

| Method and path | Request data | Response data and purpose |
|---|---|---|
| `GET /session` | No body. Requires Entra ID authentication. | `200`: signed-in user's display name, manager authorization state, and Jira connection state. An authenticated non-manager receives `managerAuthorized: false` and no dashboard data. Does not return identity or provider tokens beyond the minimum display information. |
| `POST /integrations/jira/oauth/start` | No body. Requires an authorized manager. | `200`: a short-lived Jira authorization URL using configured read-only scopes and the exact callback URI. The backend creates and validates one-time OAuth `state`; provider tokens are never returned. |
| `GET /integrations/jira/oauth/callback?code=...&state=...` | Jira authorization code and state query parameters. | Validates and consumes manager-bound state, exchanges the code on the server, stores tokens only in the configured secure store, and redirects to a fixed application route with a generic success/error code. It MUST NOT expose tokens or raw provider errors in the redirect URL. |
| `GET /sprints?state=active,upcoming,completed` | Optional comma-separated sprint states; only `active`, `upcoming`, and `completed` are accepted. The one configured board is used; its identifier is not supplied by the browser. | `200`: all matching sprints with `id`, `name`, `state`, `startDate`, and `endDate`, ordered by state (`active`, `upcoming`, `completed`), then most recent active first, upcoming start date ascending, and completed end date descending. |
| `GET /sprints/{sprintId}/dashboard?assigneeId=...&epicId=...` | Required sprint ID; optional Jira assignee account ID and epic issue key. | `200`: the selected sprint, complete filter options, filtered summary, first page of up to 100 filtered issues, `nextCursor`, and `fetchedAt`. Counts and totals use the complete matching issue set. |
| `GET /sprints/{sprintId}/dashboard/issues?assigneeId=...&epicId=...&cursor=...` | Required sprint ID and opaque cursor; optional assignee and epic filters must match the cursor's filter selection. | `200`: the next page of up to 100 issues from the same complete snapshot. The cursor is bound to the manager authorization, sprint, filters, and snapshot. If that snapshot has been replaced, return `409` and require an explicit dashboard refresh. |

### Representative response shapes

`GET /api/v1/session`:

```json
{
  "user": {
    "displayName": "Delivery Manager"
  },
  "managerAuthorized": true,
  "jiraAuthorization": {
    "status": "connected"
  }
}
```

`GET /api/v1/sprints?state=active,upcoming,completed`:

```json
{
  "sprints": [
    {
      "id": "123",
      "name": "Sprint 12",
      "state": "active",
      "startDate": "2026-12-01",
      "endDate": "2026-12-14"
    }
  ]
}
```

`GET /api/v1/sprints/123/dashboard?assigneeId=account-456`:

```json
{
  "sprint": {
    "id": "123",
    "name": "Sprint 12",
    "state": "active"
  },
  "filters": {
    "assignees": [{ "id": "account-456", "displayName": "Team Member" }],
    "epics": [{ "key": "EPMCDMETST-10", "summary": "Example epic" }]
  },
  "summary": {
    "statusCounts": [{ "status": "In Progress", "count": 2 }],
    "storyPoints": {
      "committed": 3,
      "completed": 0,
      "unestimatedIssueCount": 1
    }
  },
  "riskCounts": {
    "blocked": 0,
    "overdue": 0,
    "stale": 2
  },
  "issues": [
    {
      "key": "EPMCDMETST-42",
      "summary": "Example issue",
      "status": "In Progress",
      "storyPoints": 3,
      "assignee": { "id": "account-456", "displayName": "Team Member" },
      "epic": { "key": "EPMCDMETST-10", "summary": "Example epic" },
      "dueDate": null,
      "updatedAt": "2026-12-01T09:00:00Z",
      "risks": ["stale"]
    },
    {
      "key": "EPMCDMETST-43",
      "summary": "Example unestimated issue",
      "status": "In Progress",
      "storyPoints": null,
      "assignee": { "id": "account-456", "displayName": "Team Member" },
      "epic": { "key": "EPMCDMETST-10", "summary": "Example epic" },
      "dueDate": null,
      "updatedAt": "2026-12-01T09:00:00Z",
      "risks": ["stale"]
    }
  ],
  "nextCursor": "opaque-cursor-or-null",
  "fetchedAt": "2026-12-11T09:00:00Z"
}
```

The sample values are illustrative. Dates use ISO 8601 forms. `storyPoints`, `dueDate`, and `updatedAt` may be `null`; unestimated and missing-date behavior follows FR-026 and FR-014 through FR-016.

### API response rules

- The dashboard response MUST calculate status counts, point totals, and risk counts over the complete matching Jira result set, not just the current issue-detail page.
- `issues` entries contain the issue key, summary, workflow status, Story Points (nullable), assignee and epic display data when available, due date, last-updated date (nullable), and zero or more risk labels. The issue key links to the Jira issue.
- Issue key, summary, and status are required. If any is missing or invalid, fail the complete dashboard refresh and do not publish a snapshot. Story Points, assignee, epic, due date, and updated date may be null; display unavailable values. Unknown Jira statuses are not treated as `Blocked` or `Done`, and unknown Jira sprint states fail visibly.
- Issue details use cursor pagination with a fixed maximum of 100 issues per page. Aggregates cover the complete matching set. A sprint exceeding 500 issues returns `422` with `SPRINT_TOO_LARGE`; it MUST NOT return a truncated success result or publish an incomplete snapshot.
- Issue details are ordered with issues having one or more risks first, then by issue key ascending. Risk labels use the order `blocked`, `overdue`, `stale`.
- Filter options are complete for the selected sprint and are returned independently of the active assignee/epic filters.
- Assignee and epic filters apply together (AND) to issue details and all issue-derived status, Story Points, and risk summaries. Reset filters when the sprint changes; do not persist filter selections across reloads.
- If no active or completed sprint exists, default to the most recent upcoming sprint. If the board has no sprints, show the empty state.
- Cursor requests read the same authorization-scoped snapshot and do not call Jira again. A cursor for a replaced snapshot returns `409` with `SNAPSHOT_CHANGED`; the UI clears the data and offers an explicit refresh.
- Unknown sprints or sprints outside the configured board are rejected and MUST NOT be used to query arbitrary Jira data.
- Errors use a consistent JSON shape: `{ "code": "...", "message": "...", "requestId": "..." }`. Messages are safe for display and MUST NOT contain tokens, secrets, or raw provider payloads.
- Return `400` for invalid query/filter values (`INVALID_REQUEST` or `INVALID_FILTER`), `401` for missing/invalid Entra authentication, `403` for a non-manager or Jira permission denial, `409` when Jira authorization is required or a cursor snapshot changed, `404` for an invalid sprint, `422` when a sprint exceeds the supported issue count, `429` for Jira rate limits, `502` for Jira upstream failures, and `504` for Jira timeouts. Forward Jira `Retry-After` on `429`.
- Do not automatically retry Jira/API failures. Show an actionable error and a user-triggered retry action.
- A non-manager receives `200` with `managerAuthorized: false` from `GET /session`; `403` applies to protected dashboard-data endpoints. The OAuth callback is not a dashboard-data endpoint and MUST validate its one-time state before processing.
- A Jira failure MUST NOT return a successful-looking dashboard response with partial data.

## UI Screens and States

### 1. Sign-in and access

- Signed-out users see a sign-in action for Microsoft Entra ID.
- A signed-in, authorized Delivery Manager proceeds to the dashboard.
- A signed-in user without manager authorization sees an access-denied state; protected dashboard data is not rendered.

### 2. Jira connection

- When Jira authorization is missing, expired, or revoked, show a clear connection or reauthorization state and an action to begin Jira OAuth.
- While authorization is in progress, show a loading state.
- On successful callback, return the manager to the dashboard. On failure, show a safe explanation and an option to retry authorization.

### 3. Sprint dashboard

- The page header identifies the Jira Sprint Risk Dashboard and the selected project.
- A filter bar contains the sprint selector (active, upcoming, completed), assignee selector, and epic selector.
- The summary area shows issue counts by workflow status and committed versus completed Story Points for the selected sprint.
- The risk area summarizes blocked, overdue, and stale issues and lists each matching issue by clickable key, summary, status, assignee, epic, due date, last-updated date, and risk labels. Each issue may show multiple risk labels; issues with risks appear before issues without risks, then sort by key.
- The page indicates when the currently displayed Jira data was fetched. It does not refresh on a timer.
- Changing any filter refreshes the applicable dashboard data and updates all dependent summaries consistently.
- The assignee/epic option lists remain complete while their filters are active. Filters reset on sprint change and are not preserved across page reloads.

### 4. Dashboard loading, empty, and error states

- While a request is pending, show a clear loading state and identify the selection being loaded.
- For a board with no sprints, a sprint with no issues, or a filter with no matching issues, show an explicit empty state. If only upcoming sprints exist, select the most recent upcoming sprint.
- For Jira authorization, permission, rate-limit, timeout, service, snapshot-change, or too-large-sprint errors, show an actionable error without presenting incomplete results as current. Rate-limit errors include the server-provided retry delay; retry is user initiated.
- Display missing or invalid due/updated dates as unavailable and do not classify them as overdue or stale.
- When a newer selection is made while an earlier request is pending, do not replace the newer selection's results with the older response.
- Controls and risk labels remain keyboard accessible, and status is not communicated by color alone.

## Proposed Data Model *(PostgreSQL)*

This persistence model stores only what is needed to associate a manager's Jira authorization and maintain the latest complete, manager-scoped snapshot for each selected sprint. Entra ID remains the authority for manager authentication and authorization. Jira access and refresh tokens are stored in the approved secure store; PostgreSQL contains only a reference to that secret. Snapshots are scoped to a Jira authorization so one manager's Jira-visible data cannot be served to another manager.

| Table | Key fields | Purpose and relationships |
|---|---|---|
| `jira_authorizations` | `authorization_id` (UUID, primary key), `entra_tenant_id`, `entra_object_id`, `jira_account_id`, `jira_cloud_id`, `token_secret_reference`, `status`, `connected_at`, `updated_at` | Associates an Entra user with their Jira account and secure-store token reference. Enforce uniqueness for `(entra_tenant_id, entra_object_id)`. Never store token values here. |
| `jira_sync_runs` | `sync_run_id` (UUID, primary key), `authorization_id` (foreign key), `board_id`, `sprint_id` (required), `started_at`, `completed_at`, `status`, `issue_count`, `safe_error_code` (nullable) | Records the outcome and completeness of an on-demand fetch for one selected sprint. Error details are sanitized. |
| `jira_sprints` | `authorization_id`, `sprint_id`, `board_id`, `name`, `state`, `start_date`, `end_date`, `source_sync_run_id`, `fetched_at` | Stores the latest successful sprint snapshot for the authorized Jira user. Composite primary key: `(authorization_id, sprint_id)`. |
| `jira_issues` | `authorization_id`, `issue_key`, `project_key`, `summary`, `status`, `story_points` (nullable numeric), `assignee_account_id` (nullable), `assignee_display_name` (nullable), `epic_issue_key` (nullable), `epic_summary` (nullable), `due_date` (nullable), `jira_updated_at` (nullable), `source_sync_run_id`, `fetched_at` | Stores the latest successful issue fields needed by the dashboard. Composite primary key: `(authorization_id, issue_key)`. |
| `sprint_issues` | `authorization_id`, `sprint_id`, `issue_key`, `source_sync_run_id` | Join table for sprint-to-issue membership. Composite primary key: `(authorization_id, sprint_id, issue_key)`; references the corresponding authorization-scoped sprint and issue. |

### Persistence and freshness rules

- `GET /sprints` MUST retrieve the configured board's current sprint list from Jira on each request. A previously stored sprint list MUST NOT be returned as current after a failed request.
- `GET /sprints/{sprintId}/dashboard` MUST retrieve all required Jira pages for that selected sprint on each request, including requests caused by filter changes. The complete result is the unit of snapshot publication; snapshots are scoped by both `authorization_id` and `sprint_id`.
- The application MUST publish or replace a sprint snapshot only after every required Jira page and field has been retrieved successfully. Publication MUST be atomic so readers cannot observe a mixed or partial snapshot.
- A failed or partial fetch MUST record a failed sync run but MUST NOT publish partial data. The API MUST return the approved error, and the dashboard MUST clear the prior selection's data and show the error; a prior snapshot MUST NOT be returned or displayed as current or stale dashboard data.
- Dashboard `fetchedAt` MUST be the UTC completion time of the successful complete Jira fetch used to calculate the response, represented in ISO 8601 format.
- Retain only the latest complete snapshot for each `(authorization_id, sprint_id)` while the Jira authorization is active. A successful fetch atomically replaces that scope; historical snapshot versions are not retained.
- On Jira disconnect, manager access revocation, or user offboarding, the application MUST purge the affected authorization's snapshots and secret reference and remove the corresponding token from the approved secure store.
- Sprint, issue, membership, and sync-run rows MUST be scoped to `authorization_id`; every read MUST also enforce the requesting manager's authorization.
- The selected project key, board ID, Jira field names, Entra authorization policy, and business calendar are configuration, not browser-supplied values. Resolve configured field names from Jira metadata and fail visibly if a field is missing or ambiguous.
- Do not persist dashboard filter choices or additional user profile attributes unless a separately approved user need requires them.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST authenticate dashboard users with Microsoft Entra ID.
- **FR-002**: The system MUST authorize the Delivery Manager on the server for every protected dashboard-data operation. Frontend-only authorization MUST NOT grant access to protected data.
- **FR-003**: The system MUST use Jira Cloud OAuth 2.0 user authorization and retrieve Jira data within the authorized user's Jira permissions.
- **FR-004**: The system MUST keep Jira client secrets and OAuth access or refresh tokens out of browser code, API responses, source control, and logs.
- **FR-005**: The initial Jira data scope MUST be project `EPMCDMETST`.
- **FR-006**: The system MUST provide selectable active, upcoming, and completed sprints from one selected Jira board.
- **FR-007**: The system MUST display a clear empty state when the selected board has no available sprints or the selected sprint has no issues.
- **FR-008**: For a selected sprint, the system MUST show issue counts grouped by Jira workflow status.
- **FR-009**: The system MUST show issue counts and Story Points as sprint progress information.
- **FR-010**: The system MUST use the standard Jira Story Points field.
- **FR-011**: For the selected sprint, committed points MUST be the sum of estimates for issues currently in that sprint. Additions, removals, and re-estimates MUST change that total. Completed points MUST be the sum of estimates for selected-sprint issues whose configured Jira status maps to `Done`. These metrics MUST be shown for active, upcoming, and completed selected sprints; upcoming sprints have zero completed points.
- **FR-012**: The system MUST allow the manager to filter issues by sprint, assignee, and epic.
- **FR-013**: The system MUST apply selected filters consistently to issue details and all issue-derived status, progress, and risk summaries while keeping filter options complete for the selected sprint.
- **FR-014**: The system MUST identify an issue as blocked when its Jira status matches the configured `Blocked` status mapping.
- **FR-015**: The system MUST identify an issue as overdue when its due date is before the current date in the `Asia/Kolkata` timezone and its Jira status does not match the configured `Done` status mapping.
- **FR-016**: The system MUST identify an issue as stale at the start of the local business day after three subsequent Monday-Friday business days have fully elapsed since its last update, using the `Asia/Kolkata` timezone and no holidays. Missing or invalid update dates MUST NOT be classified as stale and MUST be displayed as unavailable.
- **FR-017**: The system MUST show each matching issue's key, summary, status, assignee, epic, due date, updated date, and risk labels; the issue key MUST link to Jira. More than one risk indicator MUST be allowed on an issue.
- **FR-018**: The system MUST request current Jira data on page load and when the sprint, assignee, or epic selection changes.
- **FR-019**: The system MUST NOT continuously poll Jira.
- **FR-020**: The system MUST prevent a response for an older sprint or filter selection from replacing results for a newer selection.
- **FR-021**: The system MUST display Jira authentication, authorization, permission, rate-limit, availability, and other required-request failures clearly.
- **FR-022**: The system MUST NOT present incomplete Jira data as a complete or current dashboard result. Missing or invalid issue key, summary, or status MUST fail the complete refresh and MUST NOT publish a snapshot; null Story Points, assignee, epic, due date, and updated date are permitted and displayed as unavailable.
- **FR-023**: The system MUST NOT send notifications or automated alerts for risks or blockers.
- **FR-024**: The interface MUST provide understandable loading, empty, success, unauthorized, and error states.
- **FR-025**: Interactive controls MUST be keyboard accessible, and important status or risk information MUST NOT rely on color alone.
- **FR-026**: The system MUST exclude issues without Story Points from numeric totals and report their count separately.
- **FR-027**: The system MUST expose the session, Jira authorization, sprint-list, and sprint-dashboard data through the application API defined in this specification.
- **FR-028**: The system MUST return complete filter options, cursor-paginated filtered issues, status counts, point totals, risk counts, and fetch time for the selected sprint dashboard. Aggregates MUST use the complete filtered issue set, regardless of issue page.
- **FR-029**: The system MUST scope persisted Jira authorizations and the latest complete per-sprint snapshots to the associated Jira authorization and MUST NOT serve one user's snapshot to another user.
- **FR-030**: The system MUST publish or replace a per-sprint database snapshot atomically only after all required Jira data for that sprint refresh has been retrieved successfully.
- **FR-031**: The system MUST retain no Jira OAuth token values in PostgreSQL; any stored token reference MUST point to the approved secure store.
- **FR-032**: The system MUST identify the successful data fetch time and MUST NOT return or display an older or partial snapshot as current or stale dashboard data after a refresh failure.
- **FR-033**: The system MUST support at most 500 issues in a sprint. A larger sprint MUST return `422` with `SPRINT_TOO_LARGE`, MUST NOT return a truncated success result, and MUST NOT publish an incomplete snapshot.
- **FR-034**: Under normal Jira availability, successful dashboard refreshes for sprints with up to 500 issues MUST meet a P95 end-to-end response time of at most 10 seconds.

### Key Entities

- **Manager**: A Delivery Manager authenticated through Microsoft Entra ID and authorized to access the dashboard.
- **Jira Authorization**: The manager's OAuth 2.0 authorization and effective Jira permissions used to access project data.
- **Board**: The selected Jira board whose sprint list defines the available sprint choices. Its identifier is not yet known.
- **Sprint**: A board-associated sprint with a name, lifecycle category (active, upcoming, or completed), and issues.
- **Issue**: A Jira work item with a key, summary, workflow status, Story Points value, assignee, epic, due date, and last-updated date as available.
- **Sprint Progress Summary**: Issue counts grouped by workflow status and committed/completed Story Points for a selected sprint.
- **Risk Indicator**: A blocked, overdue, or stale classification associated with an issue; multiple classifications may apply to one issue.
- **Dashboard Selection**: The selected sprint, assignee, and epic filters that determine the displayed Jira-derived data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In authorization tests, an authorized Delivery Manager can view protected dashboard data, while unauthenticated and unauthorized users receive none.
- **SC-002**: For representative Jira fixtures, every displayed status count and Story Points total matches the applicable source issues and selected filters.
- **SC-003**: For representative issues, the blocked, overdue, and stale classifications match the specified rules, and each flagged issue is identifiable by key and summary.
- **SC-004**: Opening the dashboard or changing a sprint or filter causes the displayed selection to refresh; no scheduled or continuous Jira polling occurs.
- **SC-005**: In simulated Jira authorization, permission, rate-limit, and service failures, the dashboard displays an error and does not label incomplete data as current.
- **SC-006**: In a selection-race test, results for an earlier selection never replace results for the latest selection.
- **SC-007**: All primary dashboard controls and risk information can be operated or understood without relying on pointer input or color alone.
- **SC-008**: Every protected dashboard-data API route rejects unauthenticated and non-manager requests and returns only the response fields defined by its contract. `GET /session` requires authentication but returns `200` with `managerAuthorized: false` for an authenticated non-manager; the OAuth callback validates its one-time state and returns no dashboard data.
- **SC-009**: An incomplete Jira fetch never replaces a previously published per-sprint database snapshot; a failed refresh returns an error, clears the dashboard data for that selection, and never returns or displays an older snapshot as current or stale data.
- **SC-010**: For successful dashboard refreshes under normal Jira availability, P95 end-to-end response time is at most 10 seconds for sprints with up to 500 issues. A sprint exceeding 500 issues returns `422` and never publishes or displays a truncated result as successful.
- **SC-011**: Issue details are returned in cursor pages of at most 100. Across pages, filtered status, Story Points, and risk aggregates remain based on the complete matching issue set.

## Assumptions

- The initial user population is the Delivery Manager described in `project_spec.md`; dashboard access is manager-only.
- The project uses Jira Cloud project `EPMCDMETST` and one board.
- Jira status mappings for `Blocked` and `Done` are configured and validated for the Jira site; their site-specific IDs/names remain to be confirmed.
- Jira supplies the issue fields needed for the dashboard, including the standard Story Points field; the specific epic field mapping must be confirmed.
- Data is refreshed on demand from the page and selection changes; continuous polling and notifications are outside the intended behavior.
- Confluence integration is not part of this feature specification. Add it only after its user workflows, data, and access rules are specified.
- Azure hosting is not selected. Azure App Service is only a candidate, not a confirmed requirement.

## Resolved Decision: Snapshot and Freshness Policy

- The application uses PostgreSQL to retain the latest complete Jira snapshot per selected sprint and Jira authorization.
- Sprint discovery is fetched live from Jira. A dashboard request, including one caused by changing filters, fetches the complete selected sprint before publishing its replacement snapshot.
- Publication is atomic. If any required Jira page or field fails, the request returns an error and the dashboard clears the old selection's data; it does not display prior data as current or stale.
- `fetchedAt` is the UTC completion timestamp of the successful complete Jira fetch.
- Keep no historical snapshot versions. Purge authorization-scoped snapshots and the secure-store token/reference on disconnect, manager access revocation, or offboarding.

## Resolved Decisions: Access, Metrics, Filters, and Release Scope

- `GET /session` returns `200` with `managerAuthorized: false` for an authenticated non-manager and no dashboard data. Protected dashboard-data endpoints return `403` to non-managers. The OAuth callback is validated using its one-time state.
- Use a single-tenant Entra application with OpenID Connect authorization-code sign-in using PKCE through the Microsoft authentication library. Validate issuer, audience, signature, expiry, nonce, and state. Require the `Dashboard.Manager` role claim on every protected dashboard-data request.
- Use an opaque server-side session cookie with `HttpOnly`, `Secure` in HTTPS, and `SameSite=Lax`; protect state-changing requests against CSRF and allow only configured frontend origins. Do not place Entra or Jira tokens in browser storage. The app session MUST NOT outlive the validated Entra token. A role removal takes effect when the next Entra token/session validation reflects the removal; deny access and purge that manager's Jira authorization data then. Logout destroys the app session and clears the cookie.
- Use Atlassian OAuth 2.0 three-legged authorization-code flow on the server and request a site-restricted grant by default. Jira OAuth state is cryptographically unpredictable, bound to the initiating manager, single-use, and expires after 10 minutes. Require exact registered redirect-URI matching; callback errors return only a generic allowlisted code.
- Request read-only Jira permissions only for the project/issues, users, boards, and sprints APIs used by the dashboard; no write scopes. Exact Atlassian scope identifiers and callback URLs are environment configuration and MUST be verified against selected Jira API operations before live OAuth testing.
- Store client secrets in local process environment or a Git-ignored local configuration file; never commit them. Local tests use mocked providers and an in-memory secure-store adapter. Hosted Azure deployments use Azure Key Vault with managed identity. Jira access/refresh tokens are never stored in PostgreSQL or browser storage; refresh credentials, when issued, are rotated in the secure store, and an invalid/revoked grant is cleared and requires reauthorization.
- Bind each Jira authorization and OAuth state to the signed-in Entra `tenantId` and `objectId`. Store only an opaque secure-store reference in PostgreSQL.
- **Standards basis**: [Microsoft authorization-code flow with PKCE](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow), [Microsoft Entra app roles](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps), and [Atlassian OAuth 2.0 3LO](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/).
- For the selected sprint, committed Story Points are the sum of estimates for current sprint members; additions, removals, and re-estimates change the total. Completed points are the sum for selected-sprint issues mapped to `Done`. Unestimated issues are excluded from sums and counted separately. Metrics are shown for every sprint state; upcoming sprints have zero completed points.
- Assignee and epic filters are single-select and combine with AND. Reset them when the sprint changes. Obtain complete filter options from the initial unfiltered dashboard response. Default to the only/most recent active sprint, otherwise the most recent completed sprint, otherwise the most recent upcoming sprint; show an empty state when there are no sprints.
- If no active or completed sprint exists, default to the most recent upcoming sprint; show an empty state if no sprint exists. Do not persist filter selections across page reloads.
- Use `Asia/Kolkata` and a Monday-Friday calendar with no holidays for prototype risk dates. A stale issue is one whose last update precedes the start of the current local business day after three subsequent business days have fully elapsed. Missing/invalid due and updated dates are displayed as unavailable and do not create risk labels.
- Require issue key, summary, and status for a successful refresh. Allow Story Points, assignee, epic, due date, and updated date to be null; display unavailable values. Unknown statuses are not `Blocked` or `Done`; unknown sprint states fail visibly.
- Apply filters to issue details and all issue-derived summaries, but never filter the option lists. Use cursor pages of up to 100 issues, compute aggregates over the full matching set, and return a clear `SPRINT_TOO_LARGE` error for more than 500 sprint issues. The target successful dashboard refresh is P95 <= 10 seconds for a sprint of up to 500 issues under normal Jira availability.
- Show issues with risks first, then sort by key; risk labels are ordered `blocked`, `overdue`, `stale`. The issue key links to Jira. Do not automatically retry failures; offer explicit user-triggered retry and forward rate-limit `Retry-After`.
- This release is a Jira-only acceptance-ready prototype. Confluence is a separate future feature. Azure hosting and production deployment are deferred; production release is blocked until hosting, monitoring, backup, and recovery are approved.

## Open Clarifications

- **Jira configuration before board-specific integration**: The Jira administrator must provide the board ID and exact project-specific `Blocked`/`Done` status names. Sprint states are mapped as `active` -> `active`, `future` -> `upcoming`, and `closed` -> `completed`. Resolve the agreed Story Points, Epic, assignee, due-date, and updated-date field names using Jira metadata; fail visibly if a name is missing or ambiguous. If the board/backend source is unavailable, show a safe unavailable-source error and do not display a prior snapshot as current or stale. Project scope is fixed at `EPMCDMETST`; these unresolved board/status values do not block T009-T013.
- **Provider configuration before T018 live auth tests**: Configure the Entra tenant/client ID/role assignment, Atlassian client ID/secret, exact Jira read-scope identifiers, registered local callback URI, and Key Vault resource/reference. These are environment-specific values, not code constants. Do not put secret values in this specification.
- **Gate approval**: The user approved T009-T013 on 2026-12-29 in place of the Product Owner and Technical Owner roles. This approval does not authorize later identity, Jira integration, or dashboard-feature tasks.
- **Performance evidence**: Define the repeatable test environment and record evidence for the 500-issue/P95 <= 10-second target before claiming acceptance.
