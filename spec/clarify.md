# Spec Review and Clarifications: Jira Sprint Risk Dashboard

**Reviewed**: 2026-12-28

**Artifacts reviewed**: `constitution.md` and `specification.md`

**Overall assessment**: The specification captures the primary manager workflows, security intent, risk categories, proposed API routes, screens, and an initial persistence model. It is not yet implementation-ready. The highest-risk gaps concern snapshot persistence, sprint/Story Point calculations, date boundaries, and identity/authorization behavior. Resolve the P0 and P1 items below before finalizing the plan and tasks.

## Priority Definitions

- **P0 - Blocking**: Conflicting requirements or an unresolved choice that changes the architecture or data contract.
- **P1 - High**: Core product, security, or correctness behavior is not deterministic.
- **P2 - Medium**: Necessary contract, UX, operational, or verification detail remains underspecified.

## P0 - Blocking Contradictions

### C-01. Snapshot persistence is both provisional and mandatory

**Locations**: `specification.md` — *Proposed Data Model*, *Persistence and freshness rules*, FR-029 through FR-032, SC-009, and *Open Clarifications*.

The data model says snapshot caching is proposed and asks whether it is acceptable. Elsewhere, FR-029 through FR-032 require persisted, authorization-scoped snapshots and SC-009 requires snapshot publication behavior. Those requirements commit to caching before the open question is answered.

**Decision needed**: Is PostgreSQL to hold a live-read-through cache of Jira data, or is the first version to read live from Jira and persist only authorization/sync metadata? If snapshots are approved, specify whether they contain the latest whole-board dataset or per-sprint datasets, how long they are retained, and what users see when refresh fails.

### C-02. Non-manager handling conflicts with the session endpoint and SC-008

**Locations**: `specification.md` — *Application API*, `GET /session`, API response rules, FR-002, and SC-008.

`GET /session` is allowed for any authenticated user so it can report `managerAuthorized`; SC-008 says every protected API route rejects non-manager requests. It is unclear whether `/session` is intentionally an exception or whether unauthorized users should receive HTTP 403 instead of an access-state response.

**Decision needed**: Define `/session` behavior for authenticated non-managers (for example, `200` with `managerAuthorized: false`, exposing no other user data) and explicitly scope SC-008 to dashboard-data endpoints.

## P1 - Core Behavior and Security Gaps

### G-01. “Committed” Story Points have no calculation rule

**Locations**: User Story 2, FR-011, API dashboard response, `Sprint Progress Summary`.

The spec defines completed points as points on issues with status `Done`, but never defines committed points. It could mean the current total of all sprint issues, the sprint-start commitment, or another baseline. It also does not say how issues added, removed, or re-estimated after sprint start affect the number.

**Decision needed**: Define the commitment snapshot and how mid-sprint changes are handled. Define the display behavior for upcoming and completed sprints, not only the current sprint.

### G-02. “Current sprint” and “selected sprint” metrics differ

**Locations**: User Story 2 acceptance scenario 4; *Sprint dashboard* screen; API response table and example; FR-011.

The UI says committed/completed Story Points are shown for the current sprint, while the user can select active, upcoming, or completed sprints and the dashboard response always contains those totals. The spec does not say whether velocity metrics are hidden, recalculated, or presented differently for a non-active sprint.

**Decision needed**: Define metric availability and labels for active, upcoming, and completed selections, and define whether the selector permits multiple active sprints if Jira returns them.

### G-03. Unestimated Story Points policy is unresolved but the sample implies one

**Locations**: FR-026, *Open Clarifications*, and the dashboard JSON example.

The sample shows one unestimated issue and `committed: 3` for an issue worth 3 points, which implies that the unestimated issue is omitted from the numeric total. FR-026 explicitly leaves that decision open. The example is marked illustrative, but it can still be read as a chosen rule.

**Decision needed**: Decide whether unestimated issues are excluded, shown separately, or handled another way. Update FR-026, the example, and the success criteria to match the decision.

### G-04. Date boundaries for overdue and stale issues are incomplete

**Locations**: FR-015, FR-016, the risk acceptance scenarios, edge cases, and *Open Clarifications*.

The spec asks which timezone and holiday calendar to use, but does not define whether “three business days” means exactly three elapsed business days or more than three, when a day begins/ends, how weekends and partial days are counted, or which timezone defines “current date” for overdue work.

**Decision needed**: Specify the timezone, business-day calendar, stale threshold boundary, treatment of the current/partial day, and date-only due-date comparison rule.

### G-05. Jira status names and lifecycle mappings are not robustly defined

**Locations**: FR-014 through FR-016; edge case about capitalization/display text; sprint state API parameter and sprint selector.

The risk rules use exact `Blocked` and `Done` status names, while the edge-case list acknowledges differing capitalization or display text without defining the outcome. Likewise, the UI categories are `active`, `upcoming`, and `completed`, but the mapping from Jira sprint states to these categories is unspecified.

**Decision needed**: Confirm exact status matching versus configurable status IDs/categories, and define the mapping from Jira sprint states to the UI labels, including unknown or future states.

### G-06. Board selection and project isolation need an explicit rule

**Locations**: FR-005, FR-006; API `GET /sprints`; `Board` entity; *Open Clarifications*.

The board ID is unknown and the API uses a configured board that the browser cannot choose. The spec does not define what happens if the board contains issues from projects other than `EPMCDMETST`, or whether all board sprints are constrained to the project key.

**Decision needed**: Confirm the board ID and require that sprint issues be restricted to project `EPMCDMETST`, or explicitly approve a broader board scope. Define behavior if the configured board is unavailable or changes.

### G-07. Manager authorization policy is not actionable yet

**Locations**: FR-001 through FR-003, `Manager` entity, `GET /session`, and *Open Clarifications*.

“Manager” is a business role, but the spec does not say whether there may be multiple managers or how Entra ID identifies them. No group, app role, or claim is selected. The contract also does not state how a signed-in non-manager is represented beyond an authorization boolean.

**Decision needed**: Identify the authorized Entra tenant and group/app-role/claim, define whether access is single-user or group-based, and specify what happens when authorization is removed during an active session.

### G-08. Entra authentication and Jira OAuth lifecycle are underspecified

**Locations**: User Story 1 scenario 4; `/integrations/jira/oauth/start`; `/integrations/jira/oauth/callback`; `Jira Authorization` entity; *Open Clarifications*.

The spec does not define the Jira OAuth scopes, callback/redirect URIs, token-refresh behavior, revocation/disconnect behavior, state expiry/replay handling, or how the callback is associated with the initiating Entra user. The approved token store is not selected. These choices affect both security and the authorization table.

**Decision needed**: Confirm the OAuth flow, minimum scopes, callback registration, state and callback validation expectations, refresh/revocation lifecycle, secure-store owner, and per-manager secret-reference scheme.

### G-09. Authorization failure state and API statuses are not fully consistent

**Locations**: `GET /session`; OAuth endpoints; API response rules; User Story 1; SC-008.

The response table gives expected codes for several cases but not the exact behavior when `/session` identifies a non-manager, when Jira authorization expires during a request, or when OAuth callback state/code validation fails. Rate-limit and upstream errors are described only as “appropriate.”

**Decision needed**: Define stable error codes and statuses for Entra authentication, manager denial, Jira authorization required/revoked, invalid OAuth callback, invalid sprint/filter IDs, Jira rate limits, and Jira service errors. Specify whether `Retry-After` or a safe retry action is shown.

### G-10. Filter semantics and summary scope are not fully defined

**Locations**: User Story 3, FR-012 and FR-013, API dashboard query parameters, response rules.

The examples imply one assignee and one epic, but the spec does not state whether selectors are single- or multi-select. FR-013 says filters apply to “applicable” summaries, leaving open which status counts, point totals, and risk counts are filtered. It also does not define whether filter-option lists remain complete or cascade after a filter is selected, or what happens when a selected option is no longer available after a sprint change.

**Decision needed**: Define single/multi-select behavior, conjunction/disjunction rules, which summary metrics are filtered, option-list behavior, and whether filters reset when the sprint changes.

### G-11. Jira issue pagination is required but the application response is unbounded

**Locations**: API response rules; `issues` response example; edge cases about Jira pages.

The API must calculate aggregates across the complete Jira result set, but the response includes an unpaginated `issues` array. The spec gives no upper bound for sprint size, maximum response size, or client pagination behavior.

**Decision needed**: Define the supported result-size target and whether issue details are paginated/cursored while aggregates are calculated over all matching issues. The backend must still handle Jira's upstream pagination without treating partial pages as complete.

### G-12. Project scope and field mappings need stronger constraints

**Locations**: FR-005, FR-010; `Issue` entity; *Persistence and freshness rules*; *Open Clarifications*.

The spec calls the Story Points field “standard” but also says its mapping is open. Jira sites can have different field IDs/configurations. Epic mapping is also open. It is not stated how unavailable or renamed fields should fail, or whether missing values should be treated as null versus a failed data load.

**Decision needed**: Confirm project-specific field mappings, field validation behavior, and which missing fields permit a partial issue versus invalidate the dashboard result.

## P2 - API, UI, Persistence, and Verification Detail

### G-13. API request validation and stable response shape are incomplete

**Locations**: *Application API* table and representative examples.

The spec does not define validation for unsupported `state` values, malformed IDs, conflicting filters, or empty values. It gives no response example for OAuth errors, application errors, or Jira failures. The sprint-list response also has no stated ordering, pagination, or maximum length.

**Decision needed**: Define query parameter validation, stable response envelopes, error example fields, sprint sorting, and any limits. Ensure the `404` rule distinguishes an unknown sprint from a sprint the user is not allowed to inspect if that distinction would leak data.

### G-14. Filter options require a first dashboard fetch, but loading behavior is unclear

**Locations**: API `GET /sprints/{sprintId}/dashboard`; *Sprint dashboard* screen.

Assignee and epic options arrive with the dashboard response, while those selections are also inputs to that request. The first request flow is implied (request without filters, then render options) but not stated. The behavior of an invalid/stale filter ID is unspecified.

**Decision needed**: Define the initial unfiltered dashboard request and the response behavior when selected filter IDs do not belong to that sprint.

### G-15. Default selection and navigation behavior are missing

**Locations**: User Story 2; *Sprint dashboard* screen; `Dashboard Selection` entity.

The page-load scenario says data is requested for the selected context, but no default sprint or filter state is defined. The spec does not say how the manager gets to another sprint category, whether the selection survives reload/navigation, or what happens when there is no active sprint.

**Decision needed**: Define the initial sprint selection (for example, active if one exists), fallback when none exists, selector organization, and whether selection/filter state persists across page reloads.

### G-16. Dashboard issue presentation needs a few interaction decisions

**Locations**: *Sprint dashboard* and *Dashboard loading, empty, and error states*.

The risk area lists issues by key and summary, but issue ordering, grouping, displayed status/assignee/epic/due date, risk count summaries, and whether issue keys link to Jira are not specified. The spec does not say whether previous successful data remains visible during a refresh or is cleared until a new response succeeds.

**Decision needed**: Define the minimum issue columns, sort/group rules, risk counts, Jira linking behavior, and loading/error treatment of previously displayed data.

### G-17. Persistence model is not yet a complete relational contract

**Locations**: *Proposed Data Model*.

The table lists some primary keys but not all required foreign keys, nullability, unique constraints, allowed `state`/`status` values, deletion behavior, or indexes. `jira_sync_runs.sprint_id` can be null, but the meaning of a board-wide sync versus a single-sprint sync is not defined. It is also unclear how stale sprint memberships are removed after Jira changes.

**Decision needed**: Define sync scope, row replacement/deletion semantics, snapshot consistency boundary, referential constraints, and which fields are nullable. Ensure sprint, issue, membership, and sync-run rows all refer to one coherent successful snapshot.

### G-18. Personal data and authorization-record lifecycle need explicit handling

**Locations**: `jira_authorizations`, `jira_issues` data model; constitution *Protect Credentials and Minimize Data Exposure*.

The database stores Entra tenant/object IDs, Jira account IDs, assignee display names, and issue content. The spec does not define retention/deletion when a manager disconnects Jira, loses access, or leaves the organization, or whether cached issue content is needed after token revocation.

**Decision needed**: Define minimum stored identity/issue fields, cache retention, purge behavior on disconnect/offboarding, and access/audit requirements. Keep tokens out of PostgreSQL as already required.

### G-19. Some UI and operational states are missing

**Locations**: *UI Screens and States*; FR-024.

Sign-in, connect-Jira, dashboard, loading, empty, and error states are covered. Sign-out, session expiration, Jira token expiration during use, callback cancellation, and retry after transient errors are not described.

**Decision needed**: Define sign-out/session-expiry behavior and recovery paths for interrupted OAuth and transient Jira failures. Decide whether a manager can explicitly disconnect Jira authorization.

### G-20. Success criteria are mostly test assertions, not service targets

**Locations**: SC-001 through SC-009.

The criteria are useful for correctness tests, but do not set measurable expectations for response time, supported issue volume, availability, or browser/device support. SC-007's accessibility outcome does not specify how keyboard and assistive-technology behavior will be evaluated.

**Decision needed**: Confirm whether the prototype needs performance/availability targets and supported browsers/viewports. Define accessibility checks (for example, keyboard-only completion of primary flows and screen-reader labels) if they are acceptance requirements.

### G-21. Project naming and Confluence scope need a product decision

**Locations**: Constitution title/project identity and scope; specification summary, assumptions, and *Open Clarifications*.

The project is referred to as Jira/Confluence automation in surrounding project context, while this feature spec explicitly excludes Confluence unless separately scoped. The constitution says new integrations require requirements first, which is consistent, but it remains unclear whether this dashboard is one Jira-only product within a broader automation project or whether Confluence is expected in this release.

**Decision needed**: Confirm Jira-only scope for this feature and identify whether Confluence will be specified as a separate feature.

## Cross-Artifact Consistency

### X-01. React version differs from the current frontend manifest

**Location**: `constitution.md` — *Technology Constraints*.

The constitution requires React/React DOM 18.3.1. The existing `frontend/package.json` previously inspected in this repository declares React and React DOM 19.3.1. The spec does not reconcile this difference.

**Decision needed**: Either update the frontend dependency plan/manifest to React 18 or amend the constitution to the intended React version before implementation.

## Recommended Clarification Order

1. Decide whether snapshot caching is required and confirm its retention, consistency, and failure behavior (C-01, G-17, G-18).
2. Resolve committed/completed point formulas, selected-sprint metric behavior, and unestimated issue handling (G-01 through G-03).
3. Confirm board/project scope, Jira status/field mappings, business calendar, timezone, and sprint default behavior (G-04 through G-06, G-12, G-15).
4. Approve the Entra manager policy and complete the Jira OAuth lifecycle and secure-store design (G-07 through G-09, G-18, G-19).
5. Finalize API filtering, pagination, validation, error contracts, and UI loading/navigation behavior (G-10, G-11, G-13 through G-16).
6. Confirm Confluence release scope, nonfunctional targets, and the React version discrepancy (G-20, G-21, X-01).

## Review Scope Note

This review identifies specification issues; it does not validate implementation, Jira configuration, Entra registration, or the security of any deployed system.
