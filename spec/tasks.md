# Implementation Tasks: Jira Sprint Risk Dashboard

**Status**: Draft - tasks after the clarification gate are blocked until Gate 0 is approved.
**Plan**: [plan.md](./plan.md) | **Specification**: [specification.md](./specification.md)

## Task Rules

- Complete tasks in dependency order. Tasks marked `Gate 0` MUST NOT start until T008 is accepted.
- A task is complete only when every acceptance criterion below is met and its verification evidence is recorded.
- If clarification changes scope or behavior, update `specification.md`, [plan.md](./plan.md), and affected task criteria before implementation.
- Do not add Confluence integration, notifications, or continuous Jira polling under these tasks.

## Phase 0 - Clarification and contract approval

### T001 - Decide Jira refresh and persistence policy

**Depends on**: None

**Acceptance criteria**:

- The specification selects live reads or a persisted snapshot/cache; the choice is consistent across the data model, FR-029 through FR-032, and SC-009.
- If snapshots are selected, the spec defines snapshot scope, completeness/publication boundary, retention, deletion, and behavior after a failed refresh.
- The spec states what `fetchedAt` means and whether prior data may remain visible during a refresh.

### T002 - Approve identity, manager authorization, and Jira OAuth behavior

**Depends on**: None

**Acceptance criteria**:

- The specification defines authorized Entra tenant and manager group/app-role/claim, including behavior when access is removed during a session.
- `/session` behavior for authenticated non-managers is explicit and reconciled with SC-008; protected dashboard-data endpoints remain manager-only.
- Jira OAuth scopes, callback registration, user association, state expiry/replay validation, refresh, revocation/disconnect, and failure statuses are specified.
- The token store and per-manager secret-reference approach are approved; token values are never stored in PostgreSQL.

### T003 - Define sprint and Story Points calculations

**Depends on**: None

**Acceptance criteria**:

- The specification defines committed and completed point formulas, including issues added/removed/re-estimated after sprint start.
- Metric availability and labels are defined for active, upcoming, and completed sprints.
- Treatment of unestimated issues is explicit and consistent in requirements, examples, and success criteria.
- Selector behavior when Jira returns zero or multiple active sprints is specified.

### T004 - Confirm Jira board, project, statuses, and field mappings

**Depends on**: None

**Acceptance criteria**:

- The configured board ID is recorded and its availability/change behavior is defined.
- Sprint issue results are explicitly constrained to project `EPMCDMETST`, or a broader scope is approved and documented.
- Jira sprint-state-to-UI-category mappings and unknown-state behavior are specified.
- Status matching and mappings for `Blocked` and `Done`, plus Story Points, epic, assignee, due date, and updated-date fields, are explicit.
- Missing or unavailable required fields have defined failure or nullable-field behavior.

### T005 - Define date and risk boundaries

**Depends on**: None

**Acceptance criteria**:

- The timezone and organization business/holiday calendar are identified.
- The stale threshold defines the exact three-business-day boundary and treatment of the current/partial day.
- Overdue behavior defines date-only due-date comparison and the current-date boundary.
- Missing dates and unknown statuses have explicit risk-classification behavior.

### T006 - Finalize filters, API behavior, and dashboard navigation

**Depends on**: T003, T004

**Acceptance criteria**:

- Assignee and epic selectors' single/multi-select behavior, conjunction semantics, reset behavior, and affected summaries are defined.
- Initial sprint selection, no-active-sprint fallback, option-list behavior, and state persistence across reloads are specified.
- API request validation, stable error codes/statuses, sprint ordering/limits, and behavior for stale filter identifiers are documented.
- Jira upstream pagination, supported issue-volume target, and application issue pagination/response-size behavior are defined.
- The issue fields/order/linking, risk summaries, refresh-error treatment, and safe retry states are described.

### T007 - Confirm release and operational scope

**Depends on**: None

**Acceptance criteria**:

- Jira-only scope for this feature is confirmed; Confluence remains excluded unless separately specified.
- Performance, scale, browser, and accessibility verification targets are either documented or explicitly deferred.
- Azure hosting and production operations are selected, or explicitly recorded as a production-release blocker rather than an implementation assumption.
- External prerequisites and decision owners (Entra/Jira registrations, secure store, Azure) are recorded.

### T008 - Close Gate 0 and publish the approved baseline

**Depends on**: T001, T002, T003, T004, T005, T006, T007

**Acceptance criteria**:

- All P0 contradictions in [clarify.md](./clarify.md) are resolved.
- Every P1 decision is resolved before the phase that needs it; any deferred decision has an owner and does not block the next phase.
- `specification.md` reflects approved behavior and its API, data model, examples, and success criteria agree.
- `plan.md` and this task file reflect the approved decisions; constitution/manifest version mismatch is assigned to T009.
- Product/technical owners approve implementation readiness.

## Phase 1 - Local platform and project foundation

### T009 - Align application versions and dependency locks

**Depends on**: T008
**Gate**: Gate 0

**Acceptance criteria**:

- Frontend React and React DOM dependencies and their types align with the constitution's 18.3.1 baseline.
- Vite, Node.js, Express, PostgreSQL, and Docker baselines match the constitution or a formally approved amendment.
- Frontend/backend TypeScript versions and package locks are verified and reproducible.
- Clean dependency installation succeeds without committing secrets or generated dependency directories.

### T010 - Configure local Docker Compose services

**Depends on**: T008
**Gate**: Gate 0

**Acceptance criteria**:

- Compose defines the approved local PostgreSQL 15 and application services, health checks, and persistent database volume.
- Service configuration uses safe environment templates; no real credentials are checked in.
- `docker compose config` succeeds and the database passes its configured health check when started.

### T011 - Add database migrations and approved initial schema

**Depends on**: T001, T008, T009, T010
**Gate**: Gate 0

**Acceptance criteria**:

- A migration tool is selected and its use documented.
- Initial schema constraints, indexes, authorization scoping, nullability, and deletion behavior match the approved data model.
- Migrations apply to a clean PostgreSQL database and can be reapplied or safely detected as already applied.
- Automated migration tests verify the resulting schema and any required rollback/recovery behavior.

### T012 - Establish configuration validation and developer commands

**Depends on**: T009, T010
**Gate**: Gate 0

**Acceptance criteria**:

- Required environment settings are validated at startup with explicit, secret-safe errors.
- Safe `.env.example` templates document required local settings without real credentials.
- Root or application scripts consistently expose install, dev, lint, build, and test commands.
- Frontend and backend builds pass from a clean install.

### T013 - Verify M1 reproducible local foundation

**Depends on**: T011, T012
**Gate**: Gate 0

**Acceptance criteria**:

- A developer can follow the documented setup to start the local database and both applications.
- The database health check and clean migration path pass.
- Frontend lint/build and backend build/test commands pass.
- No real credentials or unapproved generated artifacts are tracked.

## Phase 2 - Entra identity and Jira authorization

### T014 - Implement Entra sign-in and validated server session

**Depends on**: T002, T013
**Gate**: Gate 0

**Acceptance criteria**:

- Sign-in establishes a server-validated Entra identity using the approved tenant/configuration.
- Missing, invalid, expired, and revoked sessions return the approved safe status and error shape.
- Session identity data is limited to the approved minimum; tokens and secrets never reach browser code or logs.
- Automated tests cover valid and invalid session cases.

### T015 - Enforce manager authorization on protected routes

**Depends on**: T014
**Gate**: Gate 0

**Acceptance criteria**:

- Every protected dashboard-data route checks the approved manager claim/group/app-role server-side.
- Authenticated non-managers receive the approved `/session` response and cannot retrieve dashboard data.
- Authorization removal takes effect according to the approved policy.
- Tests cover unauthenticated, non-manager, authorized, and authorization-removed cases for protected routes.

### T016 - Implement Jira secure-store adapter and OAuth lifecycle

**Depends on**: T002, T011, T015
**Gate**: Gate 0

**Acceptance criteria**:

- OAuth start/callback uses the approved scopes and registered redirect URI.
- OAuth state is bound to the initiating manager, expires, and cannot be replayed.
- Token exchange, refresh, revocation/disconnect, and reconnect behavior follow the approved lifecycle.
- Access and refresh tokens are stored only in the approved secure store; PostgreSQL stores only the approved reference/metadata.
- Tests cover invalid state, callback errors, missing/revoked authorization, and token-store failures without exposing secrets.

### T017 - Build sign-in, access-denied, and Jira connection UI

**Depends on**: T014, T015, T016
**Gate**: Gate 0

**Acceptance criteria**:

- Signed-out, authorized, non-manager, Jira-not-connected, OAuth-in-progress, OAuth-failure, and connected states match the approved UX.
- Users can begin/retry authorization and see safe, actionable failures.
- Keyboard navigation and semantic labels work for authentication actions.
- UI tests verify state transitions without requiring production credentials.

### T018 - Verify M2 protected manager session

**Depends on**: T015, T016, T017
**Gate**: Gate 0

**Acceptance criteria**:

- An authorized manager can sign in and complete Jira authorization in the approved test environment.
- Unauthenticated and non-manager users cannot access protected dashboard data.
- Automated tests cover identity, authorization, OAuth callback-state, and revoked/expired Jira authorization paths.
- No token or secret appears in API responses, logs, redirects, or frontend assets.

## Phase 3 - Jira board, sprint, and issue data/API

### T019 - Implement configured Jira client and field validation

**Depends on**: T004, T016, T018
**Gate**: Gate 0

**Acceptance criteria**:

- Jira requests use the current authorized manager's secure-store credentials and least-privilege scopes.
- Board/project scope and all approved Jira field mappings are configured server-side, not supplied by the browser.
- Missing board access, invalid configuration, and unavailable required fields produce the approved safe errors.
- Unit tests verify field mapping and project-scope rejection.

### T020 - Implement sprint discovery API

**Depends on**: T006, T019
**Gate**: Gate 0

**Acceptance criteria**:

- The sprint endpoint returns the approved active/upcoming/completed categories in the approved order and limits.
- Unknown Jira sprint states and an unavailable board follow documented behavior.
- Results are constrained to the configured board and approved project scope.
- Tests cover empty results, each state, unknown states, and board/project mismatch.

### T021 - Retrieve complete sprint issue data

**Depends on**: T001, T004, T019
**Gate**: Gate 0

**Acceptance criteria**:

- Jira pagination retrieves every required page or fails the whole refresh.
- A partial page set is never published or represented as a successful current result.
- The approved live-read or snapshot policy is implemented, including completeness boundary and `fetchedAt`.
- Authorization scoping prevents one manager from receiving another manager's Jira-visible data.
- Tests cover pagination, mid-fetch failure, empty sprint, and cross-authorization isolation.

### T022 - Implement sprint metrics, filtering, and dashboard API contract

**Depends on**: T003, T006, T020, T021
**Gate**: Gate 0

**Acceptance criteria**:

- API responses conform to the approved contract and stable error envelope.
- Status counts, point totals, filter options, and issue results use the approved formulas and filter semantics.
- Invalid sprint/filter identifiers are rejected without querying arbitrary Jira data.
- Application response limits/pagination follow the approved issue-volume contract.
- Contract tests cover representative active, upcoming, and completed sprints and combined filters.

### T023 - Verify Jira integration failure handling and M3

**Depends on**: T020, T021, T022
**Gate**: Gate 0

**Acceptance criteria**:

- Mocked integration tests cover Jira permission denial, timeout, rate limit, service failure, and incomplete pagination.
- No failure returns a success-shaped dashboard response or exposes raw provider payloads/secrets.
- Aggregates match complete representative fixtures.
- Data from separate Jira authorizations cannot be mixed or shared.

## Phase 4 - Sprint dashboard and filters

### T024 - Build dashboard shell and sprint selection

**Depends on**: T017, T020, T022
**Gate**: Gate 0

**Acceptance criteria**:

- Authorized managers see the project/dashboard context and sprint options grouped as approved.
- Initial selection and no-active-sprint fallback match the spec.
- Loading, no-sprints, and sprint-load error states are distinguishable.
- Sprint selection is keyboard-operable and announced with semantic labels.

### T025 - Implement assignee and epic filters

**Depends on**: T006, T022, T024
**Gate**: Gate 0

**Acceptance criteria**:

- Assignee and epic selectors implement approved selection, combination, reset, and sprint-change behavior.
- Options follow the approved complete/cascading option policy.
- Stale or invalid selected options are handled as specified.
- Filter changes request data for the exact latest selection and expose an explicit loading state.

### T026 - Render dashboard summaries, issues, and request states

**Depends on**: T022, T024, T025
**Gate**: Gate 0

**Acceptance criteria**:

- Status counts, Story Points, issue details, and fetched timestamp match the selected sprint/filter response.
- Empty, loading, authorization, Jira error, and successful states are distinct and understandable.
- A response for an older selection never overwrites the latest selection.
- No timed polling is introduced; component/API tests cover selection races and filtered summaries.

### T027 - Verify M4 sprint dashboard workflows

**Depends on**: T026
**Gate**: Gate 0

**Acceptance criteria**:

- Acceptance tests cover each sprint category, each filter independently, and assignee-plus-epic filtering.
- Displayed issues and applicable summaries match API fixtures.
- Keyboard-only users can complete sprint selection and filtering.
- No stale selection result is shown as belonging to the current selection.

## Phase 5 - Risk indicators and accessibility

### T028 - Implement blocked, overdue, and stale classification

**Depends on**: T005, T019, T021
**Gate**: Gate 0

**Acceptance criteria**:

- Risk rules use the approved Jira status mapping, timezone, and business calendar.
- Boundary cases (exact stale threshold, due today, weekends/holidays, missing dates) match the specification.
- An issue may retain multiple risk classifications; missing required data follows the approved behavior.
- Unit tests cover each rule, overlap cases, and boundary values.

### T029 - Render risk summaries and accessible risk indicators

**Depends on**: T028, T026
**Gate**: Gate 0

**Acceptance criteria**:

- Risk summaries and issue keys/summaries match the API response for current filters.
- All applicable labels are visible and meaningful without color.
- Risk controls/content have semantic labels and are usable by keyboard.
- UI tests cover no-risk, single-risk, and multiple-risk issue cases.

### T030 - Verify M5 risk and accessibility acceptance

**Depends on**: T029
**Gate**: Gate 0

**Acceptance criteria**:

- Risk acceptance scenarios pass for blocked, overdue, stale, overlapping, and no-risk cases.
- Primary dashboard workflows can be completed without pointer input.
- Accessibility checks record keyboard behavior and semantic-label verification.
- No unresolved risk calculation discrepancy remains against the approved rules.

## Phase 6 - End-to-end verification and release readiness

### T031 - Add end-to-end acceptance coverage

**Depends on**: T018, T023, T027, T030

**Acceptance criteria**:

- End-to-end coverage exercises authorized manager sign-in, Jira connection, sprint selection, filters, metrics, and risks.
- Tests cover unauthorized access, Jira authorization expiry/failure, empty data, upstream failure, and overlapping requests.
- SC-001 through SC-009 are mapped to passing tests or their approved replacements.
- Tests use mocks or a dedicated non-production test environment and do not change production Jira data.

### T032 - Run security, dependency, build, and regression checks

**Depends on**: T031

**Acceptance criteria**:

- Frontend lint/build, backend build/tests, migration tests, API contract tests, and end-to-end tests pass.
- Repository-available dependency and secret checks pass; findings are resolved or documented with an owner and disposition.
- Logs and error responses are checked for tokens, secrets, and unnecessary Jira personal data.
- No partial Jira result is presented as current and no cross-manager data leakage is observed in tests.

### T033 - Document operations and confirm production readiness

**Depends on**: T007, T010, T011, T016, T032

**Acceptance criteria**:

- Documentation covers local setup, Docker, environment templates, migrations, OAuth/Entra prerequisites, API behavior, data handling, and troubleshooting.
- Production hosting, secure-store integration, managed identity, deployment configuration, monitoring, and backup/retention responsibilities are approved and documented before production deployment.
- If production decisions remain open, the application is explicitly labeled prototype/not production-ready.
- M6 exit criteria from [plan.md](./plan.md) are satisfied, or each remaining gap has a clear blocker and owner.
