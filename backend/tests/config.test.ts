import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig } from '../src/config.ts';

const validEnvironment: NodeJS.ProcessEnv = {
  DATABASE_URL: 'postgresql://dashboard:local@localhost:5432/dashboard',
  APP_ALLOWED_ORIGINS: 'http://localhost:5173',
};

test('loads validated local configuration and defaults the port', () => {
  const config = loadConfig(validEnvironment);

  assert.equal(config.port, 3000);
  assert.equal(config.databaseUrl, validEnvironment.DATABASE_URL);
  assert.deepEqual(config.allowedOrigins, ['http://localhost:5173']);
});

test('rejects invalid database URLs without echoing their contents', () => {
  const secretUrl = 'https://user:do-not-leak@example.invalid/database';

  assert.throws(
    () => loadConfig({ ...validEnvironment, DATABASE_URL: secretUrl }),
    (error: Error) => {
      assert.match(error.message, /DATABASE_URL/);
      assert.doesNotMatch(error.message, /do-not-leak/);
      return true;
    },
  );
});

test('rejects wildcard and path-bearing origins', () => {
  assert.throws(
    () => loadConfig({ ...validEnvironment, APP_ALLOWED_ORIGINS: '*' }),
    /APP_ALLOWED_ORIGINS/,
  );
  assert.throws(
    () =>
      loadConfig({
        ...validEnvironment,
        APP_ALLOWED_ORIGINS: 'http://localhost:5173/dashboard',
      }),
    /APP_ALLOWED_ORIGINS/,
  );
});
