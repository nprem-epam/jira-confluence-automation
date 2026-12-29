export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE jira_authorizations (
      authorization_id uuid PRIMARY KEY,
      entra_tenant_id text NOT NULL,
      entra_object_id text NOT NULL,
      jira_account_id text NOT NULL,
      jira_cloud_id text NOT NULL,
      token_secret_reference text NOT NULL,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked', 'disconnected')),
      connected_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT jira_authorizations_entra_user_unique
        UNIQUE (entra_tenant_id, entra_object_id)
    );

    CREATE TABLE jira_sync_runs (
      sync_run_id uuid PRIMARY KEY,
      authorization_id uuid NOT NULL
        REFERENCES jira_authorizations (authorization_id) ON DELETE CASCADE,
      board_id text NOT NULL,
      sprint_id text NOT NULL,
      started_at timestamptz NOT NULL,
      completed_at timestamptz,
      status text NOT NULL
        CHECK (status IN ('in_progress', 'succeeded', 'failed')),
      issue_count integer CHECK (issue_count IS NULL OR issue_count >= 0),
      safe_error_code text,
      CONSTRAINT jira_sync_runs_authorization_id_unique
        UNIQUE (authorization_id, sync_run_id),
      CONSTRAINT jira_sync_runs_completion_check
        CHECK (completed_at IS NULL OR completed_at >= started_at),
      CONSTRAINT jira_sync_runs_error_check
        CHECK (status <> 'failed' OR safe_error_code IS NOT NULL),
      CONSTRAINT jira_sync_runs_state_check
        CHECK (
          (status = 'in_progress' AND completed_at IS NULL) OR
          (status IN ('succeeded', 'failed') AND completed_at IS NOT NULL)
        )
    );

    CREATE TABLE jira_sprints (
      authorization_id uuid NOT NULL
        REFERENCES jira_authorizations (authorization_id) ON DELETE CASCADE,
      sprint_id text NOT NULL,
      board_id text NOT NULL,
      name text NOT NULL,
      state text NOT NULL
        CHECK (state IN ('active', 'upcoming', 'completed')),
      start_date date,
      end_date date,
      source_sync_run_id uuid NOT NULL,
      fetched_at timestamptz NOT NULL,
      PRIMARY KEY (authorization_id, sprint_id),
      CONSTRAINT jira_sprints_source_run_fk
        FOREIGN KEY (authorization_id, source_sync_run_id)
        REFERENCES jira_sync_runs (authorization_id, sync_run_id)
        ON DELETE CASCADE
    );

    CREATE TABLE jira_issues (
      authorization_id uuid NOT NULL
        REFERENCES jira_authorizations (authorization_id) ON DELETE CASCADE,
      issue_key text NOT NULL,
      project_key text NOT NULL,
      summary text NOT NULL,
      status text NOT NULL,
      story_points numeric(8, 2)
        CHECK (story_points IS NULL OR story_points >= 0),
      assignee_account_id text,
      assignee_display_name text,
      epic_issue_key text,
      epic_summary text,
      due_date date,
      jira_updated_at timestamptz,
      source_sync_run_id uuid NOT NULL,
      fetched_at timestamptz NOT NULL,
      PRIMARY KEY (authorization_id, issue_key),
      CONSTRAINT jira_issues_source_run_fk
        FOREIGN KEY (authorization_id, source_sync_run_id)
        REFERENCES jira_sync_runs (authorization_id, sync_run_id)
        ON DELETE CASCADE
    );

    CREATE TABLE sprint_issues (
      authorization_id uuid NOT NULL,
      sprint_id text NOT NULL,
      issue_key text NOT NULL,
      source_sync_run_id uuid NOT NULL,
      PRIMARY KEY (authorization_id, sprint_id, issue_key),
      CONSTRAINT sprint_issues_sprint_fk
        FOREIGN KEY (authorization_id, sprint_id)
        REFERENCES jira_sprints (authorization_id, sprint_id)
        ON DELETE CASCADE,
      CONSTRAINT sprint_issues_issue_fk
        FOREIGN KEY (authorization_id, issue_key)
        REFERENCES jira_issues (authorization_id, issue_key)
        ON DELETE CASCADE,
      CONSTRAINT sprint_issues_source_run_fk
        FOREIGN KEY (authorization_id, source_sync_run_id)
        REFERENCES jira_sync_runs (authorization_id, sync_run_id)
        ON DELETE CASCADE
    );

    CREATE INDEX jira_sync_runs_authorization_started_idx
      ON jira_sync_runs (authorization_id, started_at DESC);
    CREATE INDEX jira_sprints_authorization_state_idx
      ON jira_sprints (authorization_id, state, start_date, end_date);
    CREATE INDEX jira_issues_authorization_project_idx
      ON jira_issues (authorization_id, project_key);
    CREATE INDEX sprint_issues_authorization_issue_idx
      ON sprint_issues (authorization_id, issue_key);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE sprint_issues;
    DROP TABLE jira_issues;
    DROP TABLE jira_sprints;
    DROP TABLE jira_sync_runs;
    DROP TABLE jira_authorizations;
  `);
};
