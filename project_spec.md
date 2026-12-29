# Jira Sprint Risk Dashboard — Technical Specification

## 1. Purpose

Build a manager-only web dashboard for a Delivery Manager overseeing 12 people working on cloud-hosted web applications. The dashboard will make sprint status, velocity, risks, and blockers visible so the manager can spot delivery concerns early.

## 2. Users and access

- **Primary user:** Delivery Manager.
- **Access:** Manager only.
- **Dashboard sign-in:** Microsoft Entra ID single sign-on.
- Enforce authorization on the server as well as in the UI.

## 3. Scope

- Build a standalone custom dashboard, not a native Jira dashboard.
- Use Jira Cloud project `EPMCDMETST` as the initial data scope.
- Support selecting active, upcoming, and completed sprints from the selected board.
- Exclude automatic notifications; show risk indicators in the dashboard only.

## 4. Functional requirements

### Sprint status

- Show issue counts grouped by the Jira workflow status.
- Show both issue counts and Story Points for sprint progress.
- For the selected sprint, committed Story Points are the sum of estimates for current sprint members; completed points are the sum for selected-sprint issues mapped to `Done`. Upcoming sprints have zero completed points; unestimated issues are excluded from sums and counted separately.
- Provide sprint selection and single-select assignee/epic filters that combine with AND. Reset assignee/epic filters when the sprint changes and do not persist them across page reloads.
- Default to the only or most recent active sprint; if none exists, use the most recent completed sprint, then the most recent upcoming sprint. Show an empty state if no sprints exist.

### Risks and blockers

- Identify blocked issues using the configured Jira `Blocked` status mapping; unknown statuses are not blocked.
- Identify overdue issues when the due date is before the current date in `Asia/Kolkata` and the issue is not mapped to `Done`. Missing/invalid due dates are not classified as overdue and are displayed as unavailable.
- Identify stale issues at the start of the local business day after three subsequent Monday-Friday business days have fully elapsed since the last update, using `Asia/Kolkata` and no holidays. Missing/invalid update dates are not classified as stale and are displayed as unavailable.
- Issue key, summary, and status are required for a successful refresh; missing/invalid values fail the refresh. Story Points, assignee, epic, due date, and updated date may be unavailable.
- Visually highlight risks and blockers; do not send notifications.

## 5. Data and integration

- **Source:** Jira Cloud REST API.
- **Project key:** `EPMCDMETST`.
- **Board:** One board; its name or ID is not yet known.
- Read the selected board's sprint list and issue data needed for status, story points, assignee, epic, due date, and last-updated date.
- Resolve the configured Story Points, Epic, assignee, due-date, and updated-date fields by their Jira display names. Fail visibly if a name is missing or ambiguous; never accept field IDs from the browser.
- Load or refresh Jira data when the page loads or the user changes the selected sprint or filters. Do not poll continuously.
- This feature is a Jira-only acceptance-ready prototype. Confluence is a separate future feature. Azure hosting and production deployment are deferred and block production release.

## 6. Proposed architecture

- **Frontend:** React web application.
- **Backend:** Node.js with TypeScript and Express, exposing a small application API to the frontend.
- **Hosting:** Prototype hosting is not selected. Azure hosting and production deployment are deferred; Azure App Service remains only a candidate for a future production decision.
- The backend calls Jira Cloud; Jira credentials and OAuth tokens must not be exposed to the browser.

## 7. Authentication and security

- Use Microsoft Entra ID to authenticate the dashboard's manager.
- The manager role is the Entra app role `Dashboard.Manager`; tenant and role assignment require administrator configuration.
- Use single-tenant OIDC authorization-code sign-in with PKCE, validated server-side sessions, CSRF protection, secure HttpOnly cookies, and `Dashboard.Manager` role checks for protected API requests.
- Use OAuth 2.0 user authorization to access Jira Cloud with the manager's Jira permissions.
- Use Atlassian 3LO authorization-code flow with site-restricted grants, read-only scopes, one-time manager-bound state, and exact registered callback matching.
- Keep OAuth secrets in local environment configuration that is Git-ignored; use mocked providers and an in-memory token store for local tests. Hosted Azure deployments use Key Vault with managed identity. Never persist Jira tokens in PostgreSQL or browser storage.
- A session cannot outlive the validated Entra token. When role removal is reflected by a renewed/validated identity, deny access and purge that manager's Jira authorization data.
- Display a clear error if Jira authorization, permissions, or API access fails; do not present incomplete data as current.

## 8. Acceptance criteria

- The manager can sign in with Entra ID and access the dashboard; unauthorized users cannot.
- The manager can select a sprint and filter issues by assignee and epic using the approved single-select, AND-combined behavior.
- Issue counts are grouped by Jira status, and sprint points distinguish committed from completed work.
- Issues meeting the blocked, overdue, or stale rules are highlighted and can be identified by issue.
- Data refreshes on page load and when the selected sprint or filters change.
- Jira API errors are visible and do not silently produce a misleading report.
- Support up to 500 issues per sprint, with successful dashboard refresh P95 <= 10 seconds under normal Jira availability; larger sprints return an explicit error rather than truncated results.

## 9. Open decisions and setup items

- Jira administrator: provide the board ID and exact project-specific `Blocked`/`Done` status names before board-specific integration. Sprint state mapping is `active` -> `active`, `future` -> `upcoming`, `closed` -> `completed`.
- If the board/backend source is unavailable, show a safe unavailable-source message and do not present a prior snapshot as current or stale.
- Supply tenant/app IDs, `Dashboard.Manager` assignment, exact Jira scope strings, registered callback, and Key Vault resource/reference as environment configuration before live provider validation; the security and token-lifecycle defaults are specified.
- Confirm the approved production hosting, monitoring, backup, and recovery approach before production release.
