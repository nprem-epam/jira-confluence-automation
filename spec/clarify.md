# Spec Review and Clarifications: Jira Sprint Risk Dashboard

**Reviewed**: 2026-12-28

**Artifacts reviewed**: `constitution.md` and `specification.md`

**Overall assessment**: The specification captures the primary manager workflows, security intent, risk categories, API routes, screens, and an initial persistence model. C-01/C-02, risk-date rules, filter/API behavior, pagination, performance baseline, and default identity/OAuth security policies are resolved. The user approved T009-T013 on 2026-12-29. Jira board ID and exact `Blocked`/`Done` values remain Jira-administrator prerequisites for board-specific integration, but do not block the approved local foundation.

## Priority Definitions

- **P0 - Blocking**: Conflicting requirements or an unresolved choice that changes the architecture or data contract.
- **P1 - High**: Core product, security, or correctness behavior is not deterministic.
- **P2 - Medium**: Necessary contract, UX, operational, or verification detail remains underspecified.

## P0 - Blocking Contradictions (resolved)

### C-01. [Resolved] Snapshot persistence is both provisional and mandatory

**Status**: Resolved on 2026-12-28 by T001 in `tasks.md`.

**Locations**: `specification.md` — *Proposed Data Model*, *Persistence and freshness rules*, FR-029 through FR-032, SC-009, and *Open Clarifications*.

At review time, the data model said snapshot caching was proposed and asked whether it was acceptable. Elsewhere, FR-029 through FR-032 required persisted, authorization-scoped snapshots and SC-009 required snapshot publication behavior. Those requirements committed to caching before the open question was answered.

**Decision recorded**: PostgreSQL retains only the latest complete snapshot per selected sprint and Jira authorization. Sprint discovery is fetched live. A complete selected-sprint fetch is published atomically; on failure the API returns an error and the UI clears the previous selection rather than displaying old data as current or stale. Keep no history; purge snapshots and secure-store token/reference on disconnect, manager access revocation, or offboarding. `fetchedAt` is the UTC completion time of the successful fetch. These rules are now reflected in `specification.md`.

### C-02. [Resolved] Non-manager handling conflicts with the session endpoint and SC-008

**Status**: Resolved on 2026-12-28.

**Locations**: `specification.md` — *Application API*, `GET /session`, API response rules, FR-002, and SC-008.

At review time, `GET /session` was allowed for any authenticated user so it could report `managerAuthorized`; SC-008 said every protected API route rejects non-manager requests.

**Decision recorded**: `GET /session` returns `200` with `managerAuthorized: false` and no dashboard data for an authenticated non-manager. Protected dashboard-data endpoints return `403`. SC-008 explicitly scopes its rejection behavior to dashboard-data endpoints; the OAuth callback validates its one-time state and returns no dashboard data.

## P1 - Core Behavior and Security Gaps

### G-01. “Committed” Story Points have no calculation rule

**Status**: Resolved on 2026-12-28 by T003.

**Locations**: User Story 2, FR-011, API dashboard response, `Sprint Progress Summary`.

**Decision recorded**: Committed points are the sum of estimates for current members of the selected sprint; additions, removals, and re-estimates change the total. Completed points are the estimates on selected-sprint issues mapped to `Done`.

### G-02. “Current sprint” and “selected sprint” metrics differ

**Status**: Resolved on 2026-12-28 by T003.

**Locations**: User Story 2 acceptance scenario 4; *Sprint dashboard* screen; API response table and example; FR-011.

**Decision recorded**: Show metrics for the selected sprint in every state; upcoming sprints have zero completed points. Default to the only/most recent active sprint, otherwise the most recent completed sprint, otherwise the most recent upcoming sprint; show an empty state when no sprints exist.

### G-03. [Resolved] Unestimated Story Points policy is clarified

**Status**: Resolved on 2026-12-28 by T003.

**Locations**: FR-026, *Open Clarifications*, and the dashboard JSON example.

At review time, the illustrative sample implied that unestimated issues were omitted from numeric totals, but FR-026 left the behavior open. T003 resolved the ambiguity: exclude unestimated issues from numeric sums and report their count separately.

**Decision recorded**: Exclude unestimated issues from numeric totals and report their count separately. FR-026 and the representative response now reflect this rule.

### G-04. [Resolved] Date boundaries for overdue and stale issues

**Status**: Resolved by user decision.

**Locations**: FR-015, FR-016, the risk acceptance scenarios, edge cases, and *Open Clarifications*.

The approved rule uses `Asia/Kolkata`, Monday-Friday business days, no holidays, and marks an issue stale at the start of the local business day after three subsequent business days have fully elapsed since its last update. Missing/invalid due or update dates are shown as unavailable and do not create risk labels. A due date becomes overdue only after its local calendar date; unknown statuses are not treated as `Blocked` or `Done`.

**Decision recorded**: The complete rule is specified in FR-014 through FR-016, the risk acceptance scenarios, and the open-clarification inventory.

### G-05. Jira workflow status mappings remain environment-specific

**Status**: Sprint mapping resolved by user approval: `active` -> `active`, `future` -> `upcoming`, and `closed` -> `completed`. Exact `Blocked`/`Done` status names are deferred to the Jira administrator before board-specific integration.

**Locations**: FR-014 through FR-016; edge case about capitalization/display text; sprint state API parameter and sprint selector.

Configured status names determine which Jira workflow statuses count as `Blocked` and `Done`. Unknown issue statuses are not classified as either risk status. The approved standard sprint-state mapping is deterministic; unknown sprint states fail the sprint-list request rather than being silently omitted.

**Deferred configuration**: The Jira administrator must provide exact `Blocked`/`Done` names before Jira board/API integration. The missing names do not block T009-T013.

### G-06. Board ID remains an administrator prerequisite

**Status**: Project scope is fixed at `EPMCDMETST`. Board ID is TBD and owned by the Jira administrator; the user approved a safe unavailable-source error with no stale snapshot display.

**Locations**: FR-005, FR-006; API `GET /sprints`; `Board` entity; *Open Clarifications*.

The API uses a configured board ID that the browser cannot choose and constrains results to `EPMCDMETST`. A missing/unavailable board returns the standard safe error; the application does not display a prior snapshot as current or stale. Any board ID change must be made through administrator-controlled configuration.

**Deferred configuration**: The Jira administrator must provide the board ID before board-specific integration. This does not block the approved local foundation.

### G-07. Default manager authorization policy is resolved; tenant setup remains

**Status**: Default policy resolved by user approval: single-tenant Entra OIDC authorization-code sign-in with PKCE and `Dashboard.Manager` app-role authorization. Tenant/app-registration values remain environment configuration for live validation.

**Locations**: FR-001 through FR-003, `Manager` entity, `GET /session`, and *Open Clarifications*.

The Entra tenant and app registration must be selected by the organization. The implementation defaults validate the role on every protected request, do not extend a session beyond the validated Entra token, and deny/purge authorization data when a renewed token no longer contains the role.

**Configuration needed before live validation**: Entra tenant/client IDs and assignment of `Dashboard.Manager`. These values are not hard-coded and do not block local foundation work.

### G-08. Entra and Jira OAuth defaults are resolved; registration values remain

**Status**: Default policy resolved by user approval: server-side Atlassian 3LO authorization-code flow, site-restricted grants, read-only scopes, 10-minute manager-bound single-use state, Key Vault for hosted Azure, and in-memory mock secure storage for local tests.

**Locations**: User Story 1 scenario 4; `/integrations/jira/oauth/start`; `/integrations/jira/oauth/callback`; `Jira Authorization` entity; *Open Clarifications*.

The policies are defined in `specification.md`. Tenant/site-specific client IDs, exact scope strings for the selected Jira operations, registered callback URI, and Key Vault resource/reference must be configured before live provider validation. Local tests use mocked providers; secrets never go in source control or PostgreSQL.

**Configuration needed before live validation**: Provide the registered callback, exact read-only scopes, and secure-store resource/reference as environment configuration.

### G-09. [Resolved] Application and OAuth callback error handling

**Status**: Resolved by user-approved defaults.

**Locations**: `GET /session`; OAuth endpoints; API response rules; User Story 1; SC-008.

`GET /session` returns `200` with `managerAuthorized: false` for an authenticated non-manager. API failures have stable status/code mappings. OAuth callback failures redirect only to a fixed application route with a generic allowlisted code; raw provider errors and tokens are never returned.

**Decision recorded**: These outcomes are specified in `specification.md`; callback URI values remain environment configuration.

### G-10. [Resolved] Filter semantics and summary scope

**Status**: Resolved by user decision.

**Locations**: User Story 3, FR-012 and FR-013, API dashboard query parameters, response rules.

Assignee/epic filters are single-select, AND-combined, reset when the sprint changes, and use complete options. They affect issue details and all issue-derived summaries; filter selections are not persisted across reloads. Invalid/stale filter IDs return a stable `400` error and are cleared by the UI.

**Decision recorded**: These rules are reflected in the API and UI sections of `specification.md`.

### G-11. [Resolved] Jira issue pagination and response limits

**Status**: Resolved by user decision.

**Locations**: API response rules; `issues` response example; edge cases about Jira pages.

Issue details use cursor pages of up to 100, with summaries calculated over the complete matching set. The prototype supports at most 500 issues per sprint; larger sprints return a clear error without a truncated success result. Successful refresh has a P95 target of 10 seconds under normal Jira availability.

### G-12. Project scope is fixed; field-name discovery needs validation

**Status**: Project scope is `EPMCDMETST`; required/nullable behavior is defined. The user approved resolving the Story Points, Epic, assignee, due-date, and updated-date field IDs from Jira metadata by display name, failing visibly if a name is missing or ambiguous. Board ID and `Blocked`/`Done` names remain Jira-administrator configuration.

**Locations**: FR-005, FR-010; `Issue` entity; *Persistence and freshness rules*; *Open Clarifications*.

The exact Jira field IDs are not supplied in advance, so the integration must resolve them from metadata by the approved names. Missing/invalid issue key, summary, or status fails the complete refresh; Story Points, assignee, epic, due date, and updated date may be null and are shown as unavailable.

**Deferred configuration**: The Jira administrator must supply the board ID and exact `Blocked`/`Done` names before board-specific integration. Field lookup must reject ambiguous or missing names.

## P2 - API, UI, Persistence, and Verification Detail

### G-13. [Resolved] API request validation and stable response shape

**Status**: Resolved by user decision.

**Locations**: *Application API* table and representative examples.

The API uses a stable `{ code, message, requestId }` error envelope and defined HTTP mappings for invalid input, authentication/authorization, Jira connection, invalid sprint, oversize sprint, rate limits, upstream failures, timeouts, and changed snapshots. Sprint-state values and ordering are specified; rate-limit `Retry-After` is forwarded and retries are user initiated.

### G-14. [Resolved] Filter options require a first dashboard fetch

**Status**: Resolved by user decision.

**Locations**: API `GET /sprints/{sprintId}/dashboard`; *Sprint dashboard* screen.

Assignee and epic options arrive with the dashboard response, while those selections are also inputs to that request. The initial unfiltered request returns complete filter options; invalid/stale filter IDs return a stable `400` error and are cleared by the UI.

### G-15. [Resolved] Default selection and navigation behavior

**Status**: Resolved by user decision.

**Locations**: User Story 2; *Sprint dashboard* screen; `Dashboard Selection` entity.

Default to the only/most recent active sprint, otherwise the most recent completed sprint, otherwise the most recent upcoming sprint. Show an empty state when there are no sprints. Filter selections do not persist across reloads.


### G-16. [Resolved] Dashboard issue presentation and refresh behavior

**Status**: Resolved by user decision.

**Locations**: *Sprint dashboard* and *Dashboard loading, empty, and error states*.

Show a Jira-linked key, summary, status, assignee, epic, due date, updated date, and risks; count risks in summaries; order risky issues before unflagged issues, then by key. T001's policy clears prior-selection data after a failed refresh. Rate limits expose `Retry-After` with user-initiated retry only.

### G-17. Persistence model is not yet a complete relational contract

**Status**: Partially resolved: T001 defines snapshot scope and purge behavior; required/nullable issue-field behavior is now specified. Remaining relational constraints and snapshot consistency details need implementation design.

**Locations**: *Proposed Data Model*.

The table lists some primary keys but not all required foreign keys, unique constraints, allowed `state`/`status` values, or indexes. Issue-field nullability is now defined. Stale membership/issue removal on a successful replacement and the remaining relational constraints are not defined.

**Decision needed**: Define replacement/deletion semantics for sprint memberships and issues and the remaining referential/unique constraints. Ensure sprint, issue, membership, and sync-run rows all refer to one coherent successful snapshot.

### G-18. Personal data and authorization-record lifecycle need explicit handling

**Status**: Partially resolved on 2026-12-28: T001 sets purge on disconnect, access revocation, and offboarding; data minimization, audit, and proof of purge remain open.

**Locations**: `jira_authorizations`, `jira_issues` data model; constitution *Protect Credentials and Minimize Data Exposure*.

The database stores Entra tenant/object IDs, Jira account IDs, assignee display names, and issue content. T001 now defines purging snapshots, authorization references, and the secure-store token when Jira is disconnected, manager access is revoked, or the user is offboarded. The minimum identity/issue fields, audit requirements, and implementation evidence for completing that purge still need definition.

**Decision needed**: Define minimum stored identity/issue fields and access/audit requirements, and add tests proving the T001 purge behavior. Keep tokens out of PostgreSQL as already required.

### G-19. Some UI and operational states are missing

**Locations**: *UI Screens and States*; FR-024.

Sign-in, connect-Jira, dashboard, loading, empty, and error states are covered. Sign-out, session expiration, Jira token expiration during use, callback cancellation, and retry after transient errors are not described.

**Decision needed**: Define sign-out/session-expiry behavior and recovery paths for interrupted OAuth and transient Jira failures. Decide whether a manager can explicitly disconnect Jira authorization.

### G-20. Prototype service targets are decided; verification method and browser support remain open

**Status**: Partially resolved: the prototype supports up to 500 sprint issues and targets successful refresh P95 <= 10 seconds under normal Jira availability. Supported browser requirements and performance-test environment/evidence remain open.

**Locations**: SC-001 through SC-009.

The performance and issue-volume targets are now measurable. Supported browser/device requirements and the environment/method for verifying the target are still unspecified. SC-007's accessibility outcome does not specify how keyboard and assistive-technology behavior will be evaluated.

**Decision needed**: Define supported browsers/viewports and the repeatable performance-test environment/evidence. Define accessibility checks (for example, keyboard-only completion of primary flows and screen-reader labels) if they are acceptance requirements.

### G-21. Project naming and Confluence scope need a product decision

**Status**: Resolved on 2026-12-28: this is a Jira-only prototype; Confluence is a separate future feature.

**Locations**: Constitution title/project identity and scope; specification summary, assumptions, and *Open Clarifications*.

The surrounding project is Jira/Confluence automation, but this feature is explicitly a Jira-only prototype. Confluence requires a separate specification.

**Decision recorded**: Confluence is excluded from this feature and may be specified separately.

## Cross-Artifact Consistency

### X-01. React version differs from the current frontend manifest

**Status**: Baseline decision resolved: retain React/React DOM 18.3.1 from the constitution; T009 performs the manifest/lockfile alignment.

**Location**: `constitution.md` — *Technology Constraints*.

The constitution requires React/React DOM 18.3.1. The existing `frontend/package.json` previously inspected in this repository declares React and React DOM 19.3.1. T009 aligns the manifest/lockfile to the decided constitution baseline.

**Implementation needed**: Align the frontend manifest and lockfile to React/React DOM 18.3.1 in T009.

## Recommended Clarification Order

1. Configure Entra/Jira registration values before live-provider validation in T018 (G-07 through G-09).
2. Before board-specific integration, obtain the Jira administrator's board ID and `Blocked`/`Done` names; field IDs will be resolved from approved display names (G-05, G-06, G-12).
3. Configure and verify the approved API and performance contracts (G-10 through G-16, G-20).
4. Define minimum data/audit needs, implementation proof for purge, supported browsers, and accessibility verification (G-18, G-20).

## Review Scope Note

This review identifies specification issues; it does not validate implementation, Jira configuration, Entra registration, or the security of any deployed system.
