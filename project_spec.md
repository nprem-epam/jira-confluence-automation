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
- Show current-sprint committed versus completed Story Points as the velocity measure.
- Provide filters for sprint, assignee, and epic.

### Risks and blockers

- Identify blocked issues by the Jira status `Blocked`.
- Identify overdue issues when the due date is before the current date and the issue is not in `Done`.
- Identify stale issues when they have not been updated for three business days.
- Visually highlight risks and blockers; do not send notifications.

## 5. Data and integration

- **Source:** Jira Cloud REST API.
- **Project key:** `EPMCDMETST`.
- **Board:** One board; its name or ID is not yet known.
- Read the selected board's sprint list and issue data needed for status, story points, assignee, epic, due date, and last-updated date.
- Use the standard Jira Story Points field.
- Load or refresh Jira data when the page loads or the user changes the selected sprint or filters. Do not poll continuously.

## 6. Proposed architecture

- **Frontend:** React web application.
- **Backend:** Node.js with TypeScript and Express, exposing a small application API to the frontend.
- **Hosting:** Internal Azure cloud hosting. Azure hosting service is undecided; Azure App Service is a candidate to confirm.
- The backend calls Jira Cloud; Jira credentials and OAuth tokens must not be exposed to the browser.

## 7. Authentication and security

- Use Microsoft Entra ID to authenticate the dashboard's manager.
- Use OAuth 2.0 user authorization to access Jira Cloud with the manager's Jira permissions.
- Keep OAuth secrets and server-side tokens in an approved secure store, such as Azure Key Vault; never commit them to source control.
- Display a clear error if Jira authorization, permissions, or API access fails; do not present incomplete data as current.

## 8. Acceptance criteria

- The manager can sign in with Entra ID and access the dashboard; unauthorized users cannot.
- The manager can select a sprint and filter issues by assignee and epic.
- Issue counts are grouped by Jira status, and sprint points distinguish committed from completed work.
- Issues meeting the blocked, overdue, or stale rules are highlighted and can be identified by issue.
- Data refreshes on page load and when the selected sprint or filters change.
- Jira API errors are visible and do not silently produce a misleading report.

## 9. Open decisions and setup items

- Identify the Jira board name or ID within project `EPMCDMETST`.
- Confirm which Azure hosting service is approved.
- Confirm how the team's business-day calendar handles holidays for the stale-issue rule.
- Decide how issues with no Story Points estimate should be represented in totals.
- Register/configure the Entra ID application and Jira OAuth 2.0 integration with the organization's administrators.
