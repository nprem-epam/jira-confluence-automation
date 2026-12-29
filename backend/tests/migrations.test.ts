import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { Client } from 'pg';

const databaseUrl = process.env.DATABASE_URL;

test(
  'creates the authorization-scoped dashboard schema',
  { skip: databaseUrl ? false : 'Set DATABASE_URL and apply migrations first.' },
  async () => {
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();

    try {
      const tables = await client.query<{ table_name: string }>(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public'
           AND table_name = ANY($1::text[])
         ORDER BY table_name`,
        [
          [
            'jira_authorizations',
            'jira_sync_runs',
            'jira_sprints',
            'jira_issues',
            'sprint_issues',
          ],
        ],
      );

      assert.deepEqual(
        tables.rows.map((row) => row.table_name),
        [
          'jira_authorizations',
          'jira_issues',
          'jira_sprints',
          'jira_sync_runs',
          'sprint_issues',
        ],
      );

      const constraints = await client.query<{ conname: string }>(
        `SELECT conname
         FROM pg_constraint
         WHERE conname = ANY($1::text[])`,
        [
          [
            'jira_authorizations_entra_user_unique',
            'jira_sprints_source_run_fk',
            'jira_issues_source_run_fk',
            'sprint_issues_sprint_fk',
            'sprint_issues_issue_fk',
            'sprint_issues_source_run_fk',
          ],
        ],
      );
      assert.equal(constraints.rowCount, 6);
    } finally {
      await client.end();
    }
  },
);

test(
  'scopes sprint membership to one Jira authorization and purges it on deletion',
  { skip: databaseUrl ? false : 'Set DATABASE_URL and apply migrations first.' },
  async () => {
    const client = new Client({ connectionString: databaseUrl });
    const authorizationId = randomUUID();
    const otherAuthorizationId = randomUUID();
    const syncRunId = randomUUID();
    const otherSyncRunId = randomUUID();
    await client.connect();

    try {
      for (const [id, account] of [
        [authorizationId, 'account-one'],
        [otherAuthorizationId, 'account-two'],
      ]) {
        await client.query(
          `INSERT INTO jira_authorizations
             (authorization_id, entra_tenant_id, entra_object_id,
              jira_account_id, jira_cloud_id, token_secret_reference)
             VALUES ($1, 'tenant', $3, $2, $2, $2)`,
          [id, account, randomUUID()],
        );
      }

      await client.query(
        `INSERT INTO jira_sync_runs
           (sync_run_id, authorization_id, board_id, sprint_id, started_at, status)
         VALUES
           ($1, $2, 'board', 'sprint', now(), 'in_progress'),
           ($3, $4, 'board', 'sprint', now(), 'in_progress')`,
        [
          syncRunId,
          authorizationId,
          otherSyncRunId,
          otherAuthorizationId,
        ],
      );
      await client.query(
        `INSERT INTO jira_sprints
           (authorization_id, sprint_id, board_id, name, state,
            source_sync_run_id, fetched_at)
         VALUES ($1, 'sprint', 'board', 'Sprint', 'active', $2, now())`,
        [authorizationId, syncRunId],
      );
      await client.query(
        `INSERT INTO jira_issues
           (authorization_id, issue_key, project_key, summary, status,
            source_sync_run_id, fetched_at)
         VALUES ($1, 'EPMCDMETST-1', 'EPMCDMETST', 'Issue', 'To Do', $2, now())`,
        [authorizationId, syncRunId],
      );
      await client.query(
        `INSERT INTO sprint_issues
           (authorization_id, sprint_id, issue_key, source_sync_run_id)
         VALUES ($1, 'sprint', 'EPMCDMETST-1', $2)`,
        [authorizationId, syncRunId],
      );

      await assert.rejects(
        client.query(
          `INSERT INTO sprint_issues
             (authorization_id, sprint_id, issue_key, source_sync_run_id)
           VALUES ($1, 'sprint', 'EPMCDMETST-1', $2)`,
          [otherAuthorizationId, otherSyncRunId],
        ),
        (error: Error & { code?: string }) => error.code === '23503',
      );

      await client.query(
        'DELETE FROM jira_authorizations WHERE authorization_id = $1',
        [authorizationId],
      );
      const remainingMembership = await client.query(
        'SELECT 1 FROM sprint_issues WHERE authorization_id = $1',
        [authorizationId],
      );
      assert.equal(remainingMembership.rowCount, 0);
    } finally {
      await client.query(
        'DELETE FROM jira_authorizations WHERE authorization_id = $1',
        [authorizationId],
      );
      await client.query(
        'DELETE FROM jira_authorizations WHERE authorization_id = $1',
        [otherAuthorizationId],
      );
      await client.end();
    }
  },
);
