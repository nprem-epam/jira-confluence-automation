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
4. **Given** the current sprint has issues with Story Points, **When** the velocity summary is displayed, **Then** committed points and completed points are shown separately, with completed points calculated from issues in Jira status `Done`.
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
- The organization holiday calendar is unavailable or has not been configured.
- The manager's Entra ID authorization is valid but their Jira access is revoked or insufficient.
- Several requests overlap because the manager changes sprint or filters before a previous request completes.
- The same issue satisfies multiple risk conditions.

## Application API *(proposed contract)*

The browser communicates only with the application API. Jira REST requests and Jira credentials remain on the server. All routes require a validated Entra ID session except the OAuth callback, which MUST validate the state from a previously initiated authorization flow. Dashboard-data endpoints additionally require manager authorization and a valid Jira authorization when Jira data is needed. `GET /session` may report the access state to any authenticated user without returning dashboard data.

All routes use the `/api/v1` prefix.

| Method and path | Request data | Response data and purpose |
|---|---|---|
| `GET /session` | No body. Requires Entra ID authentication. | `200`: signed-in user's display name, manager authorization state, and Jira connection state. Does not return identity or provider tokens beyond the minimum display information. |
| `POST /integrations/jira/oauth/start` | No body. Requires an authorized manager. | `200`: a short-lived Jira authorization URL. The backend creates and validates OAuth `state`; provider tokens are never returned. |
| `GET /integrations/jira/oauth/callback?code=...&state=...` | Jira authorization code and state query parameters. | Validates state, exchanges the code on the server, stores tokens only in the approved secure store, and redirects to the dashboard with a success or safe error result. It MUST NOT expose tokens in the redirect URL. |
| `GET /sprints?state=active,upcoming,completed` | Optional comma-separated sprint states. The one configured board is used; its identifier is not supplied by the browser. | `200`: matching sprints with `id`, `name`, `state`, `startDate`, and `endDate`. |
| `GET /sprints/{sprintId}/dashboard?assigneeId=...&epicId=...` | Required sprint ID; optional Jira assignee account ID and epic issue key. | `200`: the selected sprint, filter options, filtered issue list, status counts, committed/completed Story Points, applicable risk classifications, and `fetchedAt`. The response contains only data the manager is permitted to see. |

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
  "fetchedAt": "2026-12-11T09:00:00Z"
}
```

The sample values are illustrative. Dates use ISO 8601 forms. `storyPoints` on an issue may be `null`; the aggregate treatment of unestimated issues remains subject to FR-026 and its open clarification.

### API response rules

- The dashboard response MUST calculate status counts and point totals over the complete matching Jira result set, not just a partial upstream page.
- `issues` entries contain the issue key, summary, workflow status, Story Points (nullable), assignee and epic display data when available, due date, last-updated date, and zero or more risk labels.
- Filter options are returned with the dashboard response so the UI can populate its assignee and epic selectors from the selected sprint.
- Unknown sprints or sprints outside the configured board are rejected and MUST NOT be used to query arbitrary Jira data.
- Errors use a consistent JSON shape: `{ "code": "...", "message": "...", "requestId": "..." }`. Messages are safe for display and MUST NOT contain tokens, secrets, or raw provider payloads.
- Expected outcomes include `401` for missing/invalid Entra authentication, `403` for a non-manager, `409` when Jira authorization is required, `404` for an invalid sprint, and an appropriate rate-limit or upstream-service error when Jira is unavailable.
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
- The summary area shows issue counts by workflow status and committed versus completed Story Points for the current sprint.
- The risk area summarizes blocked, overdue, and stale issues and lists each matching issue by key and summary. Each issue may show multiple risk labels.
- The page indicates when the currently displayed Jira data was fetched. It does not refresh on a timer.
- Changing any filter refreshes the applicable dashboard data and updates all dependent summaries consistently.

### 4. Dashboard loading, empty, and error states

- While a request is pending, show a clear loading state and identify the selection being loaded.
- For a board with no selectable sprints, a sprint with no issues, or a filter with no matching issues, show an explicit empty state.
- For Jira authorization, permission, rate-limit, timeout, or service errors, show an actionable error without presenting incomplete results as current.
- When a newer selection is made while an earlier request is pending, do not replace the newer selection's results with the older response.
- Controls and risk labels remain keyboard accessible, and status is not communicated by color alone.

## Proposed Data Model *(PostgreSQL)*

This is a proposed persistence model; confirm the snapshot/cache and retention policy before implementation. It stores only what is needed to associate a manager's Jira authorization and maintain a complete, manager-scoped snapshot of the selected board's Jira data. Entra ID remains the authority for manager authentication and authorization. Jira access and refresh tokens are stored in the approved secure store; PostgreSQL contains only a reference to that secret. Snapshots are scoped to a Jira authorization so one manager's Jira-visible data cannot be served to another manager.

| Table | Key fields | Purpose and relationships |
|---|---|---|
| `jira_authorizations` | `authorization_id` (UUID, primary key), `entra_tenant_id`, `entra_object_id`, `jira_account_id`, `jira_cloud_id`, `token_secret_reference`, `status`, `connected_at`, `updated_at` | Associates an Entra user with their Jira account and secure-store token reference. Enforce uniqueness for `(entra_tenant_id, entra_object_id)`. Never store token values here. |
| `jira_sync_runs` | `sync_run_id` (UUID, primary key), `authorization_id` (foreign key), `board_id`, `sprint_id` (nullable), `started_at`, `completed_at`, `status`, `issue_count`, `safe_error_code` (nullable) | Records the outcome and completeness of an on-demand board/sprint fetch. Error details are sanitized. |
| `jira_sprints` | `authorization_id`, `sprint_id`, `board_id`, `name`, `state`, `start_date`, `end_date`, `source_sync_run_id`, `fetched_at` | Stores the latest successful sprint snapshot for the authorized Jira user. Composite primary key: `(authorization_id, sprint_id)`. |
| `jira_issues` | `authorization_id`, `issue_key`, `project_key`, `summary`, `status`, `story_points` (nullable numeric), `assignee_account_id` (nullable), `assignee_display_name` (nullable), `epic_issue_key` (nullable), `epic_summary` (nullable), `due_date` (nullable), `jira_updated_at`, `source_sync_run_id`, `fetched_at` | Stores the latest successful issue fields needed by the dashboard. Composite primary key: `(authorization_id, issue_key)`. |
| `sprint_issues` | `authorization_id`, `sprint_id`, `issue_key`, `source_sync_run_id` | Join table for sprint-to-issue membership. Composite primary key: `(authorization_id, sprint_id, issue_key)`; references the corresponding authorization-scoped sprint and issue. |

### Persistence and freshness rules

- Only a fully retrieved Jira result set is published as the latest snapshot. Fetch all required Jira pages before replacing the applicable snapshot.
- A failed or partial fetch records a failed sync run but MUST NOT publish a partial snapshot or return the previous snapshot as if it were current.
- Dashboard `fetchedAt` reflects the successful source fetch used to calculate the response.
- Sprint, issue, membership, and sync-run rows MUST be scoped to `authorization_id`; every read MUST also enforce the requesting manager's authorization.
- The selected project key, board ID, Story Points field mapping, Entra authorization policy, and business calendar are configuration, not browser-supplied values. The board ID and field mapping remain open setup decisions.
- Do not persist dashboard filter choices or additional user profile attributes unless a separately approved user need requires them.
- Snapshot retention and deletion behavior MUST be confirmed before production use.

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
- **FR-011**: For the current sprint, the system MUST show committed and completed Story Points separately. Completed points MUST correspond to issues whose Jira status is `Done`.
- **FR-012**: The system MUST allow the manager to filter issues by sprint, assignee, and epic.
- **FR-013**: The system MUST apply selected filters consistently to displayed issue details and applicable status, progress, and risk summaries.
- **FR-014**: The system MUST identify an issue as blocked when its Jira status is exactly `Blocked`.
- **FR-015**: The system MUST identify an issue as overdue when its due date is before the current date and its Jira status is not `Done`.
- **FR-016**: The system MUST identify an issue as stale when it has not been updated for three business days, using the agreed organization calendar.
- **FR-017**: The system MUST show each matching issue's key and summary and MUST allow more than one risk indicator to apply to an issue.
- **FR-018**: The system MUST request current Jira data on page load and when the sprint, assignee, or epic selection changes.
- **FR-019**: The system MUST NOT continuously poll Jira.
- **FR-020**: The system MUST prevent a response for an older sprint or filter selection from replacing results for a newer selection.
- **FR-021**: The system MUST display Jira authentication, authorization, permission, rate-limit, availability, and other required-request failures clearly.
- **FR-022**: The system MUST NOT present incomplete Jira data as a complete or current dashboard result.
- **FR-023**: The system MUST NOT send notifications or automated alerts for risks or blockers.
- **FR-024**: The interface MUST provide understandable loading, empty, success, unauthorized, and error states.
- **FR-025**: Interactive controls MUST be keyboard accessible, and important status or risk information MUST NOT rely on color alone.
- **FR-026**: The system MUST treat issues without Story Points according to an explicitly approved product-owner decision. **[NEEDS CLARIFICATION: decide whether unestimated issues are excluded from numeric totals, shown separately, or handled another way.]**
- **FR-027**: The system MUST expose the session, Jira authorization, sprint-list, and sprint-dashboard data through the application API defined in this specification.
- **FR-028**: The system MUST return filter options, filtered issues, status counts, point totals, risk labels, and fetch time together for the selected sprint dashboard request.
- **FR-029**: The system MUST scope persisted Jira authorizations and snapshots to the associated Jira authorization and MUST NOT serve one user's snapshot to another user.
- **FR-030**: The system MUST publish a database snapshot only after all required Jira data for that refresh has been retrieved successfully.
- **FR-031**: The system MUST retain no Jira OAuth token values in PostgreSQL; any stored token reference MUST point to the approved secure store.
- **FR-032**: The system MUST identify the data fetch time and MUST NOT use an older or partial snapshot as a successful current response after a refresh failure.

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
- **SC-008**: Every documented protected API route rejects unauthenticated and non-manager requests and returns only the response fields defined by its contract.
- **SC-009**: An incomplete Jira fetch never replaces a previously published database snapshot, and a failed refresh is never returned as a successful current dashboard response.

## Assumptions

- The initial user population is the Delivery Manager described in `project_spec.md`; dashboard access is manager-only.
- The project uses Jira Cloud project `EPMCDMETST` and one board.
- Jira statuses `Blocked` and `Done` use the exact names specified by the project rules.
- Jira supplies the issue fields needed for the dashboard, including the standard Story Points field; the specific epic field mapping must be confirmed.
- Data is refreshed on demand from the page and selection changes; continuous polling and notifications are outside the intended behavior.
- Confluence integration is not part of this feature specification. Add it only after its user workflows, data, and access rules are specified.
- Azure hosting is not selected. Azure App Service is only a candidate, not a confirmed requirement.

## Open Clarifications

- **Board selection**: What is the Jira board name or numeric ID for project `EPMCDMETST`?
- **Business calendar**: Which timezone and organization holiday calendar determine the current date and three-business-day stale rule?
- **Story Points with no estimate**: How should unestimated issues contribute to progress and velocity totals?
- **Epic mapping**: Which Jira field or relationship supplies the epic value for filtering?
- **Manager authorization**: Which Entra ID group, app role, or claim identifies an authorized Delivery Manager?
- **Hosting**: Which Azure hosting service is approved?
- **Snapshot policy**: Is caching the latest complete Jira snapshot acceptable, and what retention and deletion period is required?
- **Secure-store mapping**: Which approved secure store will hold Jira tokens, and what reference format should PostgreSQL use to locate a manager's token?
- **Confluence scope**: Is Confluence automation intended for this dashboard, or should it remain a separate feature with its own specification?
