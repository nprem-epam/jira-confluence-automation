# Implementation Plan: Jira Sprint Risk Dashboard

**Branch**: `Not assigned` | **Date**: 2026-12-28 | **Spec**: [specification.md](./specification.md)

**Status**: Draft - implementation is gated on specification clarifications.

## Summary

Deliver a manager-only dashboard for Jira Cloud project `EPMCDMETST` that shows sprint status, Story Points progress, and blocked, overdue, and stale issues. The React frontend will use an application API exposed by the Node.js/Express backend. Microsoft Entra ID will authenticate dashboard users, server-side authorization will limit access to managers, and Jira OAuth 2.0 will access Jira using the manager's permissions.

The work is sequenced so requirements and security decisions are closed before implementation, followed by local platform setup, identity and Jira integration, sprint data/API, dashboard workflows, risk rules, and release validation. Confluence integration, notifications, and continuous Jira polling are out of scope.

## Technical Context

**Language/Version**: TypeScript; Node.js 26.15.1; React/React DOM 18.3.1; PostgreSQL 15.x.

**Primary Dependencies**: Vite 8.4.3; Express 5.3.0; TypeScript toolchains in `frontend` and `backend` (exact alignment to be checked against lockfiles).

**Storage**: PostgreSQL 15 via Docker for the data model approved in the clarification gate. The current proposed model stores manager-scoped Jira snapshots and authorization metadata; caching and retention are not approved yet. Jira OAuth tokens MUST remain in an approved secure store, never PostgreSQL.

**Testing**: Frontend Oxlint, TypeScript/Vite production build, backend TypeScript build and Node test runner; add mocked Jira/API integration tests and end-to-end authorization/dashboard tests as their harness is selected.

**Target Platform**: Local Windows development with Docker; production target is internal Azure, with the hosting service not yet selected.

**Project Type**: Web application with separate React frontend and Express API.

**Performance Goals**: Not specified. Establish response-time and supported issue-volume targets if required before release planning.

**Constraints**:

- The backend is the security boundary for manager authorization and Jira access.
- Use only the configured board and project scope; do not accept arbitrary Jira project/board identifiers from the browser.
- Do not expose Jira credentials, OAuth tokens, or raw provider payloads to the browser or logs.
- Fetch Jira data on page load and selection changes; do not continuously poll.
- Do not present partial or failed Jira results as current.
- Use the versions mandated by `constitution.md`. The existing frontend manifest previously declared React 19.3.1, so it must be reconciled to React 18.3.1 before frontend implementation.

**Scale/Scope**: One Jira Cloud project (`EPMCDMETST`), one configured board, and a manager-only use case. Expected issue volume, number of authorized managers, and simultaneous users are not defined.

## Constitution Check

| Principle | Plan response | Gate |
|---|---|---|
| User and workflow value | Implement only the manager sprint, progress, filter, and risk workflows in `specification.md`. | Review new product scope against the spec. |
| Server-side identity and authorization | Validate Entra identity and manager authorization on protected backend operations; use the manager's Jira permissions. | No protected dashboard endpoint is implemented before the manager policy is approved. |
| Credential protection | Keep Jira tokens in an approved secure store and redact secrets and provider payloads from logs/errors. | No OAuth integration before the token store and lifecycle are approved. |
| Reliable Jira data | Handle upstream pagination and failures; never present incomplete data as current; no continuous polling. | Data refresh and cache behavior must be resolved at Gate 0. |
| Clear separation | Frontend calls the application API; backend owns auth, Jira access, business rules, and persistence. | Verify API contract before frontend integration. |
| Focused validation | Add tests for authorization, Jira failures, calculations, persistence, filter behavior, and selection races. | Required lint, type-check, build, and tests must pass before each milestone closes. |
| Accessible UI | Provide keyboard-operable controls and non-color-only risk/status cues. | Include keyboard and assistive-technology checks in release validation. |
| Constitution alignment | Follow React 18.3.1, Vite 8.4.3, Node 26.15.1, Express 5.3.0, PostgreSQL 15.x, and Docker Engine 29.10.2. | Resolve the existing React 19 manifest mismatch before implementation. |

### Entry Gate 0 - Resolve Blocking Clarifications

Implementation MUST NOT start until the following are resolved in `specification.md` and this plan is updated:

1. Choose live Jira reads versus a persisted snapshot/cache; if caching is selected, define snapshot scope, atomic publication, retention, deletion, and refresh-failure behavior.
2. Resolve `/session` behavior for authenticated non-managers and reconcile it with SC-008.
3. Define committed/completed Story Points for active, upcoming, and completed sprints, including changed sprint scope and unestimated issues.
4. Confirm the board ID, project isolation rule, sprint-state mapping, Story Points field, and epic field.
5. Define manager authorization (tenant and group/app role/claim) and the Jira OAuth scopes, callback, token lifecycle, and approved secure store.
6. Define timezone, business calendar, stale threshold boundary, due-date comparison, and sprint/filter default behavior.
7. Reconcile React 18.3.1 in the constitution with the current React 19 frontend dependency manifest.

## Milestones and Phases

### Phase 0 - Clarification and contract approval

**Milestone M0: Implementation-ready specification**

- Resolve Entry Gate 0 and the blocking/high-priority items in [clarify.md](./clarify.md).
- Update `specification.md` with approved metric formulas, authorization and OAuth behavior, board/field mappings, filter semantics, API errors, persistence policy, and date rules.
- Confirm Confluence remains outside this feature.
- Record decisions and owners for any item that remains deferred; no implementation work may depend on a deferred decision.

**Exit criteria**:

- No unresolved P0 findings remain.
- P1 decisions that affect a milestone's behavior are resolved before that milestone begins.
- `specification.md`, `constitution.md`, and this plan are mutually consistent.

### Phase 1 - Local platform and project foundation

**Milestone M1: Reproducible local development**

- Align frontend dependencies and lockfile with React/React DOM 18.3.1 and the constitution's Vite baseline.
- Verify Node.js/TypeScript versions and backend dependency lockfile against the approved baseline.
- Define Docker Compose services for PostgreSQL 15 and the application services, health checks, named data volume, and safe local environment configuration.
- Add database migration tooling and the initial schema only after Gate 0 approves the persistence model.
- Establish shared developer commands for installing, running, building, linting, and testing each application.
- Define configuration validation and safe startup failure behavior for missing required settings.

**Exit criteria**:

- PostgreSQL starts locally with Docker and accepts a health check.
- Both applications build from a clean dependency install.
- No real credentials are present in tracked files.
- Database migrations can be applied reproducibly to a clean local database.

### Phase 2 - Entra identity and Jira authorization

**Milestone M2: Protected manager session and Jira connection**

- Implement Entra sign-in/session handling and server-side validation.
- Enforce the approved manager group/app-role/claim on every protected dashboard-data endpoint.
- Implement the approved Jira OAuth 2.0 user authorization and callback flow, including state validation and the approved token refresh/revocation lifecycle.
- Store tokens only in the approved secure store; persist only the approved authorization metadata/reference in PostgreSQL.
- Implement the session/Jira authorization status response and user-facing sign-in, access-denied, connect, reauthorize, and failure states.

**Exit criteria**:

- Authorized manager can sign in; unauthenticated and unauthorized users cannot retrieve protected data.
- Jira authorization can be completed and failures are surfaced safely.
- Automated tests cover invalid identity, missing manager authorization, missing/revoked Jira authorization, and callback-state failures.
- No tokens or secrets appear in API responses, logs, or frontend assets.

### Phase 3 - Jira board, sprint, and issue data/API

**Milestone M3: Complete, authorized Jira dashboard API**

- Configure the confirmed board and project scope server-side.
- Validate Jira field mappings for status, Story Points, assignee, epic, due date, and last-updated date.
- Retrieve active, upcoming, and completed sprint options with the approved Jira-to-product state mapping.
- Implement safe validation for sprint and filter identifiers; reject sprints outside the configured board/project scope.
- Retrieve all required Jira issue pages and calculate status counts, point totals, filter options, and issue fields according to approved rules.
- Implement the approved snapshot/live-read strategy, refresh tracking, complete-result publication, and no-stale-success behavior.
- Implement the documented API routes, response/error envelopes, and rate-limit/upstream failure mapping.
- Add integration tests using mocked Jira responses, including pagination, partial-page failure, permission denial, rate limiting, and stale responses.

**Exit criteria**:

- API responses match the approved contract and never contain Jira tokens or unauthorized data.
- Aggregates match representative complete Jira fixtures for each supported sprint state and filter combination.
- Partial or failed Jira fetches do not produce a successful current dashboard response.
- Data from one Jira authorization cannot be served to another.

### Phase 4 - Sprint dashboard and filters

**Milestone M4: Manager can inspect sprint delivery**

- Implement the dashboard shell and initial sprint selection behavior.
- Add the sprint, assignee, and epic selectors with approved single/multi-select and reset semantics.
- Display issue counts grouped by Jira workflow status and committed/completed Story Points as defined in Gate 0.
- Render issue details and current data timestamp from the application API.
- Implement loading, empty, unauthorized, and error states.
- Ensure changes to sprint or filters refresh dependent data and older responses cannot overwrite newer selections.
- Do not add timed polling.

**Exit criteria**:

- A manager can select each supported sprint category and apply each filter independently and together.
- Displayed issue lists and summaries agree with the selected filters and API fixture data.
- No data from a previous selection is presented as current for a newer selection.

### Phase 5 - Risk indicators and accessibility

**Milestone M5: Risks are correctly identified and understandable**

- Implement blocked, overdue, and stale rules using the approved status mapping, timezone, and business calendar.
- Show risk summaries and issue keys/summaries with all applicable labels.
- Add explicit behavior for issues missing due dates, assignees, epics, or Story Points as approved.
- Complete keyboard operation, semantic labels, and non-color-only status/risk indicators.
- Add unit tests around date boundaries, weekends/holidays, overlapping risk categories, and exact status mappings.

**Exit criteria**:

- Risk classifications match the approved rule set for boundary and representative fixtures.
- Each risk issue is identifiable; multiple risk classifications are not collapsed or lost.
- Primary dashboard workflows can be completed with keyboard navigation and risk meaning is available without color alone.

### Phase 6 - End-to-end verification and release readiness

**Milestone M6: Acceptance-ready prototype**

- Run frontend lint/build, backend build/tests, database migration tests, API contract tests, and end-to-end manager/Jira authorization workflows.
- Verify behavior for Jira errors, incomplete results, expired authorization, empty sprint, and overlapping filter requests.
- Run dependency and secret checks available in the repository.
- Document local setup, Docker usage, environment variable templates, OAuth/admin prerequisites, API contract, data handling, and troubleshooting.
- Confirm Azure hosting, secure-store integration, managed identity, deployment configuration, monitoring, and backup/retention responsibilities before production deployment.

**Exit criteria**:

- Acceptance scenarios and success criteria SC-001 through SC-009 pass.
- Relevant lint, type-check, build, and test commands pass; any deferred check is recorded with its reason.
- Deployment is not marked production-ready until Azure hosting and secure-store decisions are approved and verified.

## Dependencies and Decision Gates

| Dependency/decision | Needed by | Current state |
|---|---|---|
| Jira board ID and project isolation | Phase 3 | Open |
| Entra authorized-manager policy | Phase 2 | Open |
| Jira OAuth registration, scopes, callback, token lifecycle | Phase 2 | Open |
| Approved secure token store and secret-reference mapping | Phase 2 | Open |
| React 18 dependency alignment | Phase 1 | Constitution/manifest mismatch |
| Snapshot versus live-read policy and retention | Phase 1/3 | Contradictory; must resolve at Gate 0 |
| Story Points/commitment formulas and unestimated issue behavior | Phase 3/4 | Open |
| Jira status and sprint state mapping | Phase 3/5 | Open |
| Business calendar and timezone | Phase 5 | Open |
| Azure hosting and production operations | Phase 6 | Open |
| Confluence feature scope | Scope control | Excluded from this feature pending separate specification |

## Validation Commands

Use the project scripts where available:

```powershell
npm run lint --prefix frontend
npm run build --prefix frontend
npm run build --prefix backend
npm test --prefix backend
docker compose config
```

Run `docker compose config` after the Compose definition is implemented in Phase 1. Add migration, API integration, and end-to-end test commands after the approved test harness and database migration tooling are selected.

## Project Structure

### Documentation (this feature)

```text
spec/
├── constitution.md       # Project principles and technology constraints
├── specification.md      # User journeys and acceptance requirements
├── clarify.md            # Review findings and unresolved decisions
└── plan.md               # This implementation plan
```

### Source Code

```text
work/weekly-reports/
├── docker-compose.yml
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── components/
│   │   └── features/
│   │       ├── sprints/
│   │       ├── velocity/
│   │       └── risks/
│   └── tests/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── jira/
│   │   │   ├── sprints/
│   │   │   └── dashboard/
│   │   └── db/
│   │       └── migrations/
│   └── tests/
├── contracts/
│   └── openapi.yaml
├── infra/
│   └── azure/
├── project_spec.md
└── spec/
    ├── constitution.md
    ├── specification.md
    ├── clarify.md
    └── plan.md
```

**Structure Decision**: Use the existing separate `frontend` and `backend` applications and the folder conventions in `constitution.md`. Keep Jira integration and business rules server-side. Add the database migration area only after the persistence decision is approved. Keep deployment-specific Azure artifacts limited to `infra/azure/`.

## Open Plan Risks

- Gate 0 findings may change the API contract, database schema, and phase dependencies; update this plan after clarification rather than implementing against provisional choices.
- Production delivery depends on organization-managed Entra/Jira registrations and Azure approvals that are outside the repository.
- Exact performance and scale targets are not specified; establish them before treating the plan as production-ready.
