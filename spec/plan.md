# Implementation Plan: Jira Sprint Risk Dashboard

**Branch**: `Not assigned` | **Date**: 2026-12-28 | **Spec**: [specification.md](./specification.md)

**Status**: Draft - implementation is gated on specification clarifications.

## Summary

Deliver a manager-only dashboard for Jira Cloud project `EPMCDMETST` that shows sprint status, Story Points progress, and blocked, overdue, and stale issues. The React frontend will use an application API exposed by the Node.js/Express backend. Microsoft Entra ID will authenticate dashboard users, server-side authorization will limit access to managers, and Jira OAuth 2.0 will access Jira using the manager's permissions.

The work is sequenced so requirements and security decisions are closed before implementation, followed by local platform setup, identity and Jira integration, sprint data/API, dashboard workflows, risk rules, and release validation. Confluence integration, notifications, and continuous Jira polling are out of scope.

## Technical Context

**Language/Version**: TypeScript; Node.js 26.15.1; React/React DOM 18.3.1; PostgreSQL 15.x.

**Primary Dependencies**: Vite 8.4.3; Express 5.3.0; TypeScript toolchains in `frontend` and `backend` (exact alignment to be checked against lockfiles).

**Storage**: PostgreSQL 15 via Docker stores authorization metadata and the latest complete snapshot per selected sprint and Jira authorization. A successful complete fetch atomically replaces that sprint's snapshot; snapshots are purged, along with the secure-store token/reference, on disconnect, manager access revocation, or offboarding. Jira OAuth token values MUST remain in the approved secure store, never PostgreSQL.

**Testing**: Frontend Oxlint, TypeScript/Vite production build, backend TypeScript build and Node test runner; add mocked Jira/API integration tests and end-to-end authorization/dashboard tests as their harness is selected.

**Target Platform**: Local Windows development with Docker; production target is internal Azure, with the hosting service not yet selected.

**Project Type**: Web application with separate React frontend and Express API.

**Performance Goals**: Support up to 500 issues per sprint; successful dashboard refresh P95 <= 10 seconds under normal Jira availability.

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
| Server-side identity and authorization | Use single-tenant Entra OIDC authorization-code sign-in with PKCE and validate `Dashboard.Manager` server-side. | Default policy is approved; environment registration values are required before live provider validation. |
| Credential protection | Keep Jira tokens in Key Vault for hosted Azure deployments, use a test-only in-memory store locally, and redact secrets/provider payloads. | OAuth protocol, state, refresh/revocation, and secure-store defaults are approved; do not enable live integration before environment configuration. |
| Reliable Jira data | Handle upstream pagination and failures; never present incomplete data as current; no continuous polling. | Per-sprint snapshot policy is resolved by T001; implement and validate it after Gate 0. |
| Clear separation | Frontend calls the application API; backend owns auth, Jira access, business rules, and persistence. | Verify API contract before frontend integration. |
| Focused validation | Add tests for authorization, Jira failures, calculations, persistence, filter behavior, and selection races. | Required lint, type-check, build, and tests must pass before each milestone closes. |
| Accessible UI | Provide keyboard-operable controls and non-color-only risk/status cues. | Include keyboard and assistive-technology checks in release validation. |
| Constitution alignment | Follow React 18.3.1, Vite 8.4.3, Node 26.15.1, Express 5.3.0, PostgreSQL 15.x, and Docker Engine 29.10.2. | Resolve the existing React 19 manifest mismatch before implementation. |

### Entry Gate 0 - Approved local foundation and deferred Jira configuration

The user approved implementation on 2026-12-29, limited to T009-T013 (local platform and project foundation). T008 records this approval and the accepted deferral.

T004 remains owned by the Jira administrator. The agreed sprint-state mapping is `active` -> `active`, `future` -> `upcoming`, and `closed` -> `completed`; field IDs are resolved from the approved display names and must fail visibly if missing or ambiguous. The board ID and exact project-specific `Blocked`/`Done` names remain TBD. These values block T006 and board-specific Jira work, but do not block T009-T013. Do not start tasks beyond T013 under the current approval.

The approved unavailable-source behavior is to show a safe backend/board-unavailable error and never display an older snapshot as current or stale. T002's identity/OAuth defaults, snapshot policy, session behavior, metrics, filters, date rules, and performance target are recorded in `specification.md`. Entra/Jira registration values must be supplied before live provider validation in T018. The React 18.3.1 baseline is fixed by the constitution; T009 performs the manifest/lockfile alignment.

## Milestones and Phases

### Phase 0 - Clarification and contract approval

**Milestone M0: Implementation-ready specification**

- Resolve Entry Gate 0 and record the approved T004 deferral in [clarify.md](./clarify.md), [tasks.md](./tasks.md), and `specification.md`.
- Keep board ID and `Blocked`/`Done` values as Jira-administrator prerequisites for Jira-specific work; do not make local foundation work depend on them.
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
- Implement the approved per-sprint snapshot strategy, refresh tracking, complete-result publication, and no-stale-success behavior.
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
- Verify the 500-issue maximum, cursor pagination, and the P95 <= 10-second successful-refresh target under normal Jira availability.
- Run dependency and secret checks available in the repository.
- Document local setup, Docker usage, environment variable templates, OAuth/admin prerequisites, API contract, data handling, and troubleshooting.
- Confirm Azure hosting, secure-store integration, managed identity, deployment configuration, monitoring, and backup/retention responsibilities before production deployment.

**Exit criteria**:

- Acceptance scenarios and success criteria SC-001 through SC-011 pass.
- Relevant lint, type-check, build, and test commands pass; any deferred check is recorded with its reason.
- Deployment is not marked production-ready until Azure hosting and secure-store decisions are approved and verified.

## Dependencies and Decision Gates

| Dependency/decision | Needed by | Current state |
|---|---|---|
| Jira board ID and project isolation | Phase 3 | Board ID TBD; Jira administrator supplies it before board-specific integration; project isolation fixed to `EPMCDMETST` |
| Entra authorized-manager policy | Phase 2 | `Dashboard.Manager`, OIDC/PKCE, session, and revocation defaults approved; tenant/app assignment values required before live validation |
| Jira OAuth registration, scopes, callback, token lifecycle | Phase 2 | 3LO/state/token lifecycle defaults approved; exact scope strings and callback registration required before live validation |
| Approved secure token store and secret-reference mapping | Phase 2 | Azure Key Vault + managed identity for hosted Azure; in-memory fake for local tests; resource/reference configuration required before deployment |
| React 18 dependency alignment | Phase 1 | Baseline fixed by constitution; T009 implementation pending |
| Per-sprint snapshot policy and retention | Phase 1/3 | Resolved by T001; implement after Gate 0 |
| Story Points/commitment formulas and unestimated issue behavior | Phase 3/4 | Resolved by T003 |
| Project isolation | Phase 3 | Resolved: `EPMCDMETST` |
| Jira board, field, status, and sprint-state mappings | Phase 3/5 | Sprint-state mapping and field-name discovery policy decided; board ID and exact `Blocked`/`Done` names deferred to Jira administrator |
| Stale cutoff and missing/invalid-date behavior | Phase 5 | Resolved in T005 |
| Filter cardinality/default selection | Phase 4 | Resolved; filters, summary scope, and selection persistence are specified |
| Azure hosting and production operations | Production release | Deferred; production release blocked pending approval |
| Confluence feature scope | Scope control | Resolved: separate future feature |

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
├── plan.md               # This implementation plan
├── tasks.md              # Dependency-ordered implementation tasks
└── analyze.md            # Task complexity, risk, and gap analysis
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
- Prototype performance and scale targets are set at 500 issues and P95 <= 10 seconds under normal Jira availability; validate them in a repeatable test environment before claiming acceptance.
