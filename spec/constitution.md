# Jira Sprint Risk Dashboard Constitution

## Purpose

This constitution defines the principles and constraints for specifying, planning, implementing, and reviewing the Jira Sprint Risk Dashboard. All project artifacts and changes MUST remain consistent with it unless the constitution is explicitly amended.

## Project Identity

- **Project name:** Jira Sprint Risk Dashboard.
- **Purpose:** Provide a manager-only view of Jira sprint status, velocity, blockers, overdue work, and stale issues so delivery risks can be identified early.
- **Target user:** The Delivery Manager responsible for the team and its sprint delivery.
- The project scope and user-visible behavior are defined in `project_spec.md`.

## Core Principles

### 1. Deliver the Manager's Dashboard Needs

- The product MUST serve the Delivery Manager use case defined in `project_spec.md`.
- Sprint selection, issue status, committed and completed Story Points, assignee and epic filters, and blocked, overdue, and stale risks MUST follow the specification.
- The dashboard MUST show risk indicators without sending notifications or performing continuous polling.
- New integrations or product capabilities MUST have an explicit user need and requirements in the project specification before implementation.

### 2. Enforce Identity and Authorization on the Server

- Microsoft Entra ID MUST authenticate dashboard users.
- Manager authorization MUST be enforced by the backend on every protected operation; frontend route guards or hidden controls MUST NOT be the sole authorization mechanism.
- Jira access MUST use OAuth 2.0 user authorization and respect that user's Jira permissions.
- Missing, expired, revoked, or insufficient authorization MUST result in a clear failure state, not partial or misleading dashboard data.

### 3. Protect Credentials and Minimize Data Exposure

- Jira credentials, OAuth secrets, and access or refresh tokens MUST remain server-side and MUST NOT be committed, included in browser assets, returned by APIs, or written to logs.
- Secrets MUST be supplied through environment configuration for local development and an approved secure store, such as Azure Key Vault, in hosted environments.
- Integrations MUST use least privilege and request only the Jira data needed for the specified dashboard.
- Logs and error responses MUST omit secrets, tokens, and unnecessary Jira payloads or personal data.

### 4. Keep Jira Integration Reliable and Transparent

- Jira API authorization, permission, timeout, rate-limit, and service failures MUST be surfaced clearly to the user.
- The application MUST NOT represent incomplete or stale Jira data as current when a required request fails.
- Jira data MUST be fetched when the page loads or when the selected sprint or filters change; the application MUST NOT poll continuously.
- Jira-specific field mappings, including Story Points and epic, MUST be explicit and validated rather than silently inferred.

### 5. Separate Responsibilities and Version Data Changes

- The React frontend MUST handle presentation and user interaction and communicate with the application through its API; it MUST NOT call Jira with server credentials.
- The Node.js/Express backend MUST own authentication and authorization enforcement, application rules, Jira access, and persistence boundaries.
- HTTP routing, business logic, external-service access, and persistence MUST remain separable and testable.
- PostgreSQL schema changes MUST be versioned and reproducible across local development and deployment.

### 6. Verify Behavior with Focused Tests

- New or changed behavior MUST have focused tests, especially for authorization, Jira failure handling, risk rules, Story Points calculations, and persistence changes.
- Tests MUST NOT require production credentials or modify real Jira data.
- Bug fixes SHOULD include regression tests.
- Relevant lint, type-check, build, and test commands MUST pass before work is considered complete. Any failed or unrun validation MUST be reported.

### 7. Make the Dashboard Accessible and Understandable

- The interface MUST provide clear loading, empty, success, unauthorized, and error states.
- Controls and risk indicators MUST be keyboard accessible and use semantic labels.
- Important status and risk information MUST NOT be communicated by color alone.

## Technology Constraints

- Frontend: React 18.3.1 and React DOM 18.3.1, built with Vite 8.4.3.
- Backend: Node.js 26.15.1 with Express 5.3.0 and TypeScript.
- Database: PostgreSQL 15.x, run locally through Docker Engine 29.10.2.
- Local development MUST document the Docker configuration needed for PostgreSQL and application services.
- These versions are the project's baseline. Version changes MUST be reviewed for compatibility, reflected in dependency locks and deployment configuration, and recorded in an updated technical plan. Changes to the foundational technology choices require an explicit constitution amendment.

## Folder Structure Conventions

- Keep application code, API contracts, infrastructure configuration, and project documentation in their respective top-level areas:

  ```text
  work/weekly-reports/
  ├── spec/                 # Constitution and project specifications
  ├── frontend/
  │   ├── public/           # Static assets
  │   ├── src/
  │   │   ├── app/          # App setup and routing
  │   │   ├── api/          # Application API client
  │   │   ├── auth/         # Sign-in and authorization UI
  │   │   ├── components/   # Shared UI components
  │   │   └── features/     # Feature areas: sprints, velocity, risks
  │   └── tests/            # Frontend tests when not colocated
  ├── backend/
  │   ├── src/
  │   │   ├── controllers/  # HTTP request/response handling
  │   │   ├── errors/       # Application and API errors
  │   │   ├── middleware/   # Authentication, authorization, and request middleware
  │   │   ├── routes/       # Express route registration
  │   │   ├── schemas/      # Request and response validation/types
  │   │   └── services/     # Business logic and Jira integration
  │   └── tests/            # Backend tests
  ├── contracts/            # Frontend/backend API contracts
  ├── infra/azure/          # Azure deployment configuration
  ├── docker-compose.yml    # Local application and PostgreSQL services
  └── project_spec.md
  ```

- Keep Jira API access in backend integration services; frontend feature modules MUST use the application API.
- Database schema changes and migrations MUST be kept in a dedicated backend database/migrations area and applied in a reproducible order.
- Keep environment-specific values in environment files or approved secret stores. Commit only safe templates such as `.env.example`.
- Add new folders only when they have a clear responsibility; do not create parallel or duplicate layers.

## Coding Standards

- Use TypeScript for frontend and backend application code. Keep strict type checking enabled and avoid `any` unless its use is justified and isolated.
- Use `PascalCase` for React component names and component files (for example, `SprintSelector.tsx`); use `camelCase` for functions, variables, and hooks (`useSprintData.ts`).
- Use `camelCase` for general TypeScript module filenames and `kebab-case` for multiword directory names. Preserve the established `app.ts` and `server.ts` backend entry-point names.
- Use `PascalCase` for TypeScript types and interfaces. Use `UPPER_SNAKE_CASE` for true module-level constants and environment variable names.
- Use descriptive, domain-specific names; avoid unexplained abbreviations and generic names such as `data`, `utils`, or `helpers` when a more precise name is available.
- Organize code by feature in the frontend and by HTTP, domain/service, integration, and persistence responsibility in the backend. Keep files focused on one primary responsibility.
- Name tests with a `.test.ts` or `.test.tsx` suffix and colocate them with the relevant feature or mirror the source structure under a test directory.
- Name database migrations with an ordered timestamp or sequence and a concise description; migrations MUST be safe to apply consistently across environments.
- Follow the repository formatter and linter configuration. Do not introduce project-wide style exceptions for a local preference.

## Scope and Open Decisions

- Jira Cloud project `EPMCDMETST` is the initial data scope. The board name or ID remains an open setup decision.
- The linked project specification defines Jira integration; Confluence integration is not currently specified and MUST NOT be added until its use cases, data access, and authorization requirements are documented.
- The prototype risk calendar is `Asia/Kolkata`, Monday-Friday, with no holidays. An issue without Story Points is excluded from numeric sums and counted separately.
- The Jira board ID and site-specific sprint, status, Story Points, epic, assignee, due-date, and updated-date mappings remain administrator setup decisions.
- T002 security defaults are approved: single-tenant Entra OIDC authorization-code sign-in with PKCE, `Dashboard.Manager` authorization, server-side sessions, Jira 3LO authorization-code flow, one-time manager-bound state, read-only scopes, and secure-store token handling.
- Tenant/app IDs, app-role assignment, exact Jira scopes/callback, and Key Vault resource/reference are environment configuration required before live provider validation; do not hard-code or place secrets in documentation.
- Use an in-memory secure-store fake for local automated tests and Azure Key Vault with managed identity for hosted Azure deployments.
- Azure hosting and production deployment are deferred; hosting, monitoring, backup, and recovery MUST be approved before production release, not before prototype implementation.

## Governance

- Specifications, plans, tasks, implementation, and reviews MUST remain consistent with this constitution and `project_spec.md`.
- When requirements are ambiguous or conflict with this constitution, the conflict MUST be raised and resolved in the responsible specification or plan before implementation.
- Amendments MUST be explicit and reflected in affected project artifacts.
