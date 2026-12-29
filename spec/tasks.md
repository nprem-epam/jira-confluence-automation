# Implementation Tasks: Jira Sprint Risk Dashboard

**Status**: T008 approved the local foundation scope (T009-T013); Jira-specific work remains gated on deferred T004 configuration.
**Plan**: [plan.md](./plan.md) | **Specification**: [specification.md](./specification.md)

## Task Rules

- Complete tasks in dependency order. Tasks marked `Gate 0` MUST NOT start until T008 is accepted.
- A task is complete only when every acceptance criterion below is met and its verification evidence is recorded.
- If clarification changes scope or behavior, update `specification.md`, [plan.md](./plan.md), and affected task criteria before implementation.
- Do not add Confluence integration, notifications, or continuous Jira polling under these tasks.

## Phase 0 - Clarification and contract approval

### T001 - Decide Jira refresh and persistence policy

**Depends on**: None
**Status**: Complete (2026-12-28)

**Acceptance criteria**:

- **Decision**: Persist the latest complete snapshot per selected sprint and Jira authorization; retrieve the sprint list live from Jira.
- Publish or replace a sprint snapshot atomically only after all required Jira pages and fields have been fetched successfully.
- Keep only the latest snapshot per authorization/sprint. Purge snapshots and secure-store token/reference on disconnect, manager access revocation, or offboarding.
- On refresh failure, return an explicit error and clear the dashboard data for that selection; do not return or display the older snapshot as current or stale.
- Define `fetchedAt` as the UTC completion time of the successful complete Jira fetch.
- The data model, persistence/freshness rules, FR-029 through FR-032, SC-009, and open clarifications in `specification.md` consistently reflect this decision.

### T002 - Approve identity, manager authorization, and Jira OAuth behavior

**Depends on**: None
**Status**: Complete - defaults approved by the user on 2026-12-29; provider registration values are required before live authentication tests

**Acceptance criteria**:

- **Decided**: Use a single-tenant Entra app with OIDC authorization-code sign-in via PKCE and a supported Microsoft authentication library. Validate issuer, audience, signature, expiry, nonce, and state.
- **Decided**: Authorize only the Entra app role `Dashboard.Manager` on every protected API request. Authenticated non-managers receive `200` with `managerAuthorized: false` from `/session`; protected dashboard-data endpoints return `403`.
- **Decided**: Use an opaque server-side session with `HttpOnly`, `Secure` under HTTPS, and `SameSite=Lax` cookies; CSRF protection for state-changing requests; exact allowed-origin configuration; and no browser token storage. The app session cannot outlive the validated Entra token. Role removal takes effect when the next token/session validation reflects it; deny access and purge that manager's Jira authorization data then. Logout destroys the app session and clears the cookie.
- **Decided**: Use Atlassian OAuth 2.0 three-legged authorization-code flow server-side with site-restricted grants, read-only scopes only, exact redirect-URI matching, and random one-time manager-bound `state` expiring after 10 minutes. Callback failures use a fixed safe redirect and generic error code.
- **Decided**: Bind Jira authorization to the Entra `tenantId` and `objectId`. Never store provider tokens in PostgreSQL or browser storage. Rotate refreshed tokens in the secure store; invalid/revoked grants require reconnection and their stored token is removed.
- **Decided**: Use Azure Key Vault with managed identity for hosted Azure environments. Local automated tests use mocked providers and an in-memory secure-store adapter; local client secrets are supplied only through process environment or a Git-ignored local configuration file.
- Tenant/client IDs, role assignment, exact registered callback, exact read-scope identifiers, and Key Vault resource/reference are environment values, not code constants; configure them before live provider tests in T018.

### T003 - Define sprint and Story Points calculations

**Depends on**: None
**Status**: Complete (2026-12-28)

**Acceptance criteria**:

- **Decision**: For the selected sprint, committed points are the sum of estimates for current sprint members; additions, removals, and re-estimates change the total. Completed points are the estimates for selected-sprint issues mapped to `Done`.
- **Decision**: Exclude unestimated issues from numeric sums and report their count separately.
- **Decision**: Show metrics for active, upcoming, and completed selected sprints; upcoming sprints have zero completed points.
- Sprint selection defaults to the only/most recent active sprint, otherwise the most recent completed sprint, otherwise the most recent upcoming sprint; show an empty state if no sprints exist.
- The specification's requirements, response example, and success criteria agree with these decisions.

### T004 - Confirm Jira board, project, statuses, and field mappings

**Depends on**: None
**Status**: Deferred for local foundation - Jira administrator owns the remaining values, required before Jira board/API integration

**Acceptance criteria**:

- **Decided**: Sprint issue results are constrained to project `EPMCDMETST`.
- **Decided**: Map Jira sprint states `active` -> `active`, `future` -> `upcoming`, and `closed` -> `completed`; unknown states fail visibly.
- **Decided**: Resolve configured Jira fields by the supplied names (Story Points, Epic, assignee, due date, updated date); fail visibly if a field is missing or ambiguous.
- **Deferred**: The Jira administrator must provide the board ID and exact project status names for `Blocked` and `Done` before board-specific API work. Keep the board ID in environment configuration, never in code.
- **Decided**: If the board/backend source is unavailable, show the standard unavailable-source error and do not display a prior snapshot as current or stale.
- **Decided**: Issue key, summary, and status are required; if missing or invalid, fail the complete refresh and do not publish a snapshot. Story Points, assignee, epic, due date, and updated date may be null and are displayed as unavailable.
- **Decided**: Unknown issue statuses are not treated as `Blocked` or `Done`.

### T005 - Define date and risk boundaries

**Depends on**: None
**Status**: Complete

**Acceptance criteria**:

- **Decided**: Use the `Asia/Kolkata` timezone and a Monday-Friday business calendar with no holidays for the prototype.
- **Decided**: An issue becomes stale at the start of the local business day after three subsequent Monday-Friday business days have fully elapsed since its last update.
- **Decided**: A due date is overdue only after its local calendar date. Missing/invalid due and updated dates are displayed as unavailable and are not classified as overdue/stale.
- **Decided**: Unknown Jira statuses do not count as `Blocked` or `Done`.

### T006 - Finalize filters, API behavior, and dashboard navigation

**Depends on**: T003, T004
**Status**: Blocked - Jira configuration dependency T004 remains incomplete

**Acceptance criteria**:

- **Decided**: Assignee and epic selectors are single-select, combine with AND, reset on sprint change, and use complete options from the first unfiltered dashboard response.
- **Decided**: Default to the only/most recent active sprint, otherwise the most recent completed sprint, otherwise the most recent upcoming sprint; show an empty state when no sprints exist.
- **Decided**: Filters apply to issue details and all issue-derived summaries; filter options remain complete. Filters are not persisted across reloads. Invalid/stale filters return `400` and the UI clears the rejected filter.
- **Decided**: Show linked issue key, summary, status, assignee, epic, due date, updated date, and risks; order risky issues first, then key ascending. Risk labels order as `blocked`, `overdue`, `stale`.
- **Decided**: Use cursor pages of up to 100 issue details, while calculating summaries over the complete matching set. Support at most 500 issues per sprint; larger sprints return an explicit error and no truncated result.
- **Decided**: Target successful dashboard refresh P95 <= 10 seconds for a sprint of up to 500 issues under normal Jira availability.
- **Decided**: Use a stable error envelope and the specified HTTP/error-code mapping, forward `Retry-After` for Jira rate limits, and offer manual retry without automatic retries.
- **Decided**: Sprint lists are ordered active, upcoming, completed; within each state, active sprints are most-recent-first, upcoming by earliest start date, and completed by most-recent end date.
- Complete T006 after the Jira board and field/status configuration dependency in T004 is approved.

### T007 - Confirm release and operational scope

**Depends on**: None
**Status**: Complete (2026-12-28)

**Acceptance criteria**:

- **Decided**: This release is a Jira-only acceptance-ready prototype; Confluence is a separate future feature.
- **Decided**: Azure hosting and production deployment are deferred and are production-release blockers until hosting, monitoring, backup, and recovery are approved.
- **Decided**: Prototype scale is at most 500 sprint issues, with successful dashboard refresh P95 <= 10 seconds under normal Jira availability. Supported browser targets remain open; accessibility checks remain required by the constitution.
- Entra/Jira administrator, platform owner, Delivery Manager/organization calendar owner, and product owner are recorded as responsible decision roles.

### T008 - Close Gate 0 and publish the approved baseline

**Depends on**: T001, T002, T003, T005, T007
**Status**: Complete (2026-12-29) - user approved T009-T013; T004 board ID and Blocked/Done mappings are deferred to the Jira administrator and remain prerequisites for Jira-specific integration

**Acceptance criteria**:

- All P0 contradictions in [clarify.md](./clarify.md) are resolved.
- Every P1 decision is resolved before the phase that needs it; deferred T004 configuration has the Jira administrator as owner and does not block the local foundation, but blocks Jira board/API work.
- `specification.md` reflects approved behavior and its API, data model, examples, and success criteria agree.
- `plan.md` and this task file reflect the approved decisions; constitution/manifest version mismatch is assigned to T009.
- **Approved by the user on 2026-12-29**: Start T009-T013 only. Do not start identity/Jira integration or dashboard feature tasks under this approval.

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
- Configure Vitest and React Testing Library for frontend tests, Playwright for browser E2E tests, and retain Node.js `node:test` for backend tests.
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

- Sign-in uses OIDC authorization code with PKCE and validates issuer, audience, signature, expiry, nonce, and state.
- The server-side session uses the approved cookie attributes, CSRF, and configured-origin policy; it cannot outlive the validated Entra token.
- Missing, invalid, expired, and revoked sessions return the approved safe status and error shape.
- Session identity data is limited to the approved minimum; tokens and secrets never reach browser code or logs.
- Automated tests cover valid and invalid session cases.

### T015 - Enforce manager authorization on protected routes

**Depends on**: T014
**Gate**: Gate 0

**Acceptance criteria**:

- Every protected dashboard-data route checks the `Dashboard.Manager` role claim server-side.
- Authenticated non-managers receive the approved `/session` response and cannot retrieve dashboard data.
- When a renewed/validated Entra identity no longer has the role, access is denied and authorization-scoped Jira data is purged.
- Tests cover unauthenticated, non-manager, authorized, and authorization-removed cases for protected routes.

### T016 - Implement Jira secure-store adapter and OAuth lifecycle

**Depends on**: T002, T011, T015
**Gate**: Gate 0

**Acceptance criteria**:

- OAuth start/callback uses configured read-only scopes and the exact registered redirect URI.
- OAuth state is unpredictable, bound to the initiating Entra tenant/object, single-use, and expires after 10 minutes.
- Token exchange, refresh, revocation/disconnect, and reconnect behavior follow the approved lifecycle.
- Access and refresh tokens are stored only in the secure-store adapter; hosted Azure uses Key Vault with managed identity, local tests use an in-memory fake, and PostgreSQL stores only an opaque reference/metadata.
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
- Sprints with more than 500 issues return `422 SPRINT_TOO_LARGE` and never publish an incomplete snapshot; tests cover 500 and 501 issue cases.
- A partial page set is never published or represented as a successful current result.
- The approved per-sprint snapshot policy is implemented, including the completeness boundary and `fetchedAt`.
- Authorization scoping prevents one manager from receiving another manager's Jira-visible data.
- Tests cover pagination, mid-fetch failure, empty sprint, and cross-authorization isolation.

### T022 - Implement sprint metrics, filtering, and dashboard API contract

**Depends on**: T003, T006, T020, T021
**Gate**: Gate 0

**Acceptance criteria**:

- API responses conform to the approved contract and stable error envelope.
- Populate `contracts/openapi.yaml` with the approved routes, schemas, errors, and pagination contract; validate API responses against it.
- Status counts, point totals, filter options, and issue results use the approved formulas and filter semantics.
- Invalid sprint/filter identifiers are rejected without querying arbitrary Jira data.
- Invalid/stale filter IDs return the approved `400` error; issue cursors are bound to the manager, sprint, filters, and snapshot.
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
- SC-010 and SC-011 are mapped to repeatable performance and pagination checks with the environment and results recorded.

### T032 - Run security, dependency, build, and regression checks

**Depends on**: T031

**Acceptance criteria**:

- Frontend lint/build, backend build/tests, migration tests, API contract tests, and end-to-end tests pass.
- Performance verification records the P95 refresh time for a 500-issue sprint under normal Jira availability and confirms the 10-second bound.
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
