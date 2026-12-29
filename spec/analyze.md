# Task Analysis: Jira Sprint Risk Dashboard

**Reviewed**: 2026-12-28
**Inputs**: [specification.md](./specification.md), [constitution.md](./constitution.md), [clarify.md](./clarify.md), [plan.md](./plan.md), and [tasks.md](./tasks.md)

## Assessment Summary

The 33 tasks form a largely coherent, forward-only dependency graph: all post-Gate-0 work is transitively dependent on T008, and the task order broadly follows the plan's phases. T001-T007 decisions are recorded except deferred Jira administrator input for T004; P0 conflicts C-01/C-02 are resolved. The user approved T009-T013 on 2026-12-29; T006 and board-specific Jira work remain dependent on T004.

The task set is not yet fully execution-ready. The OpenAPI file is an empty placeholder (T022 now owns its contract), selected frontend/E2E test tools still need configuration, and data/session security and operational decisions need a concrete implementation design. Treat complexity as relative implementation complexity, not a calendar estimate.

### Complexity scale

- **Low**: bounded decision, configuration, or verification work with few external interfaces.
- **Medium**: multiple modules or acceptance paths, but mostly within the application's control.
- **High**: security-sensitive, cross-system, data-consistency, or broad integration work with substantial external dependencies.

## Per-Task Assessment

| Task | Complexity | Dependencies | Primary risks and observations |
|---|---|---|---|
| T001 - Decide Jira refresh and persistence policy | Medium | None | **Resolved**: latest complete per-sprint snapshot per authorization; atomic replacement, no stale display on failure, and purge on disconnect/access removal/offboarding. Keep implementation consistent with the decision in `specification.md`. |
| T002 - Approve identity, manager authorization, and Jira OAuth behavior | High | None | **Complete at policy level**: Entra OIDC/PKCE, role checks, session/cookie controls, Jira 3LO state/token handling, Key Vault and local mock defaults are specified. Tenant/app IDs and exact callback/scope settings remain required before live provider tests. |
| T003 - Define sprint and Story Points calculations | High | None | **Complete**: selected-sprint current membership/estimates define committed points; completed points use mapped Done issues; unestimated issues are excluded and counted separately. |
| T004 - Confirm Jira board, project, statuses, and field mappings | Medium | None | Deferred by user approval for the local foundation. Jira administrator must provide the board ID and exact `Blocked`/`Done` values before board-specific integration; field IDs will be resolved by display name and must fail if missing/ambiguous. |
| T005 - Define date and risk boundaries | Medium | None | **Complete**: `Asia/Kolkata`, Monday-Friday/no holidays, exact three-subsequent-business-day cutoff, date-missing behavior, and unknown status treatment are specified. |
| T006 - Finalize filters, API behavior, and dashboard navigation | High | T003, T004 | Product/API behavior and performance targets are decided. T006 is blocked only by its T004 dependency for board and site-specific field/status mappings. |
| T007 - Confirm release and operational scope | Medium | None | **Complete**: Jira-only prototype; Confluence separate; Azure hosting and production operations are explicitly deferred and block production release. |
| T008 - Close Gate 0 and publish the approved baseline | High | T001, T002, T003, T005, T007 | Complete for the user-approved T009-T013 foundation scope. T004 is deferred with the Jira administrator as owner; it still blocks T006 and board-specific integration. |
| T009 - Align application versions and dependency locks | Medium | T008 | React 18.3.1 is the decided baseline; the dependency downgrade from React 19 can still expose type/plugin compatibility changes. Confirm manifests, locks, and CI. |
| T010 - Configure local Docker Compose services | Medium | T008 | Compose currently needs implementation. Port collisions, service startup order, health checks, and safe local secrets can affect reproducibility. |
| T011 - Add database migrations and approved initial schema | High | T001, T008, T009, T010 | Per-sprint snapshots are approved. Transactional publication, authorization-scoped keys, deletion, and migration testing need a selected database/test harness. |
| T012 - Establish configuration validation and developer commands | Medium | T009, T010 | Vitest/React Testing Library and Playwright are selected for frontend/E2E tests; the task must configure them and wire commands. Backend `node --test` has no tests yet. |
| T013 - Verify M1 reproducible local foundation | Medium | T011, T012 | Depends on a clean-install environment and usable setup documentation. The criteria should name a reproducible Windows workflow and avoid relying on developer-local state. |
| T014 - Implement Entra sign-in and validated server session | High | T002, T013 | Enforce the specified issuer/audience/signature/expiry/nonce/state checks, session/cookie controls, CSRF, CORS, expiry, and logout. Tenant/app registration values are required before live provider validation in T018; local development can use mocks. |
| T015 - Enforce manager authorization on protected routes | High | T014 | A missed route or stale authorization claim could expose data. Require a route inventory and tests for every protected API route, not only representative routes. |
| T016 - Implement Jira secure-store adapter and OAuth lifecycle | High | T002, T011, T015 | Implement the approved redirect/state/token lifecycle with fail-closed secure-store behavior and disconnect cleanup. Exact scope/callback and Key Vault environment values are required before live validation; local tests use the in-memory fake. |
| T017 - Build sign-in, access-denied, and Jira connection UI | Medium | T014, T015, T016 | Cover the specified signed-out, access-denied, OAuth-in-progress/failure, disconnected, and connected states with safe generic errors and credential-free UI tests. |
| T018 - Verify M2 protected manager session | High | T015, T016, T017 | Requires an approved non-production Entra/Jira test setup or reliable fakes. A successful local mock alone does not verify provider callback configuration. |
| T019 - Implement configured Jira client and field validation | High | T004, T016, T018 | Jira API version, cloud/site selection, pagination behavior, and field metadata validation are not specified as implementation artifacts. Rate limits and provider schema changes need resilient handling. |
| T020 - Implement sprint discovery API | Medium | T006, T019 | Sprint ordering and input validation are decided; site-specific sprint-state mapping and board authorization still depend on T004. |
| T021 - Retrieve complete sprint issue data | High | T001, T004, T019 | Full pagination, partial failures, atomic snapshot behavior, 500-issue limit, and authorization isolation are coupled. |
| T022 - Implement sprint metrics, filtering, and dashboard API contract | High | T003, T006, T020, T021 | Combines calculations, filtering, response limits, and contract conformance. The OpenAPI artifact is empty and must be populated as part of this task before contract validation. |
| T023 - Verify Jira integration failure handling and M3 | High | T020, T021, T022 | Requires fixtures/mocks for Jira pagination, rate limits, permission errors, and refresh failures. Test tools are selected, but fixtures and tests still need implementation. |
| T024 - Build dashboard shell and sprint selection | Medium | T017, T020, T022 | Default sprint and no-sprint behavior are decided. UI tests need the selected frontend runner. |
| T025 - Implement assignee and epic filters | Medium | T006, T022, T024 | Filter cardinality, AND, reset, complete options, summary scope, invalid-filter handling, and persistence behavior are decided. |
| T026 - Render dashboard summaries, issues, and request states | High | T022, T024, T025 | Selection race handling, paged issue details, filtered aggregate consistency, and no-stale-success behavior cross frontend and backend boundaries. Automated UI/API test support is selected but not yet configured or implemented. |
| T027 - Verify M4 sprint dashboard workflows | Medium | T026 | Requires representative, deterministic fixtures and a browser-level test harness for keyboard and selection workflows. |
| T028 - Implement blocked, overdue, and stale classification | High | T005, T019, T021 | Date boundaries are decided; exact site-specific `Blocked` and `Done` mappings remain dependent on T004. Unknown statuses must not be silently treated as either mapping. |
| T029 - Render risk summaries and accessible risk indicators | Medium | T028, T026 | Risk counts and issue details must use the same filter scope as the dashboard. Accessibility acceptance needs specific screen-reader/browser checks, not only semantic markup assertions. |
| T030 - Verify M5 risk and accessibility acceptance | Medium | T029 | The specification's SC-007 does not state an evaluation method or browser support; define the manual/automated accessibility evidence before claiming acceptance. |
| T031 - Add end-to-end acceptance coverage | High | T018, T023, T027, T030 | Entra/Jira OAuth journeys are difficult to run in CI without a mock boundary or dedicated test tenant. Keep tests isolated from production and document which flows use fakes. |
| T032 - Run security, dependency, build, and regression checks | High | T031 | "Repository-available" checks are not named or wired into CI. A passing local run can be non-repeatable; findings need severity, disposition, and evidence. |
| T033 - Document operations and confirm production readiness | High | T007, T010, T011, T016, T032 | The task documents and confirms deployment prerequisites but does not deploy or implement Azure infrastructure, monitoring, backups, or recovery. It can close only as a prototype if those remain open. |

## Cross-Artifact Findings

### Blocking and high-priority items

1. **Resolved - `/session` and SC-008 (C-02).** Authenticated non-managers receive `200` with `managerAuthorized: false`; dashboard-data routes return `403`. This is now reflected in the spec.
2. **Resolved - metric semantics (G-01-G-03).** T003's current-membership formula, selected-sprint behavior, and separate unestimated count are reflected in FR-011/026 and the UI description.
3. **P1 - Security defaults are defined but require implementation evidence.** T002 now specifies OIDC/PKCE, app-role checks, session/cookie controls, OAuth state handling, token lifecycle, and store defaults. T014-T016 must implement and test these controls; environment registration values are needed before live provider validation.
4. **P1 - OpenAPI contract artifact is empty.** `contracts/openapi.yaml` exists but is 0 bytes. T022 now explicitly requires populating it with routes, schemas, errors, and pagination before contract validation.
5. **P1 - Test tooling is selected but not configured; fixtures remain absent.** The frontend has no test runner configuration or test files (the `frontend/tests` directory contains only `.gitkeep`); backend uses `node --test` but has no tests. T012 now assigns Vitest/React Testing Library and Playwright setup, while Jira mocks/fixtures and repeatable CI execution still need to be established.
6. **P1 - Data-retention implementation needs explicit acceptance.** T001 specifies deletion on disconnect, access revocation, and offboarding, but no implementation task verifies deletion of snapshots and secure-store token material or proves access is denied after revocation.

### Medium-priority alignment and scope findings

7. **P2 - Performance verification needs a repeatable environment.** The 500-issue ceiling and P95 <= 10-second target are specified, but the performance-test environment and evidence should be established before claiming the target.
8. **P2 - Prototype and production scope need a clear release boundary.** Prototype scope and production blockers are now explicit. T033 does not implement Azure infrastructure, monitoring, backups, or deployment; add a production phase only if production launch becomes in scope.
9. **P2 - Accessibility and browser verification need explicit methods.** The constitution requires keyboard access and non-color-only cues, but supported browser/viewports and assistive-technology evidence are not specified.

## Dependency and Sequencing Review

- All 33 task IDs are unique, each task has acceptance criteria, and every declared dependency points to an earlier task; no cycle or forward dependency was found.
- T001-T007 are appropriately parallel decision tasks, with T008 as the common gate.
- The main critical path is T008 -> T009/T010 -> T011/T012 -> T013 -> T014/T015/T016 -> T018 -> T019 -> T020/T021 -> T022/T023 -> UI and risk verification -> T031/T032.
- T012 now owns test-tool setup; T022 now owns populating the OpenAPI contract. Ensure these acceptance criteria are completed before dependent UI/API verification.
- T033's dependency set is adequate for documentation, but not for actual production deployment. Add deployment implementation and verification tasks if production launch is in scope.

## Recommended Updates Before Execution

1. T008 is accepted for T009-T013. Obtain T004 board ID and `Blocked`/`Done` names from the Jira administrator before T006 or board-specific integration.
2. Configure the selected test tooling, add fixtures, and populate the existing OpenAPI contract before the dependent verification tasks.
3. Implement and test the approved Entra/Jira session, token, data-retention, and offboarding behavior, including failure and revocation paths.
4. Configure repeatable performance and accessibility verification against the approved targets.
5. Keep M6 as a prototype; add Azure implementation, monitoring, backup/restore, and deployment verification tasks only if production is later required.
6. The plan's documentation inventory now includes `tasks.md` and `analyze.md`.

**Conclusion**: The task list is a useful implementation breakdown. The user approved T009-T013; T004 is deferred to the Jira administrator and remains a prerequisite for T006 and Jira board integration. T012 and T022 include test-tool setup and OpenAPI contract work.
