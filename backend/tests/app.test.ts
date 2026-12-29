import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../src/app.ts';

test('serves health and applies the configured origin allowlist', async (t) => {
  const server = createApp(['http://localhost:5173']).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP port.');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const healthResponse = await fetch(`${baseUrl}/health`, {
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(healthResponse.status, 200);
  assert.equal(
    healthResponse.headers.get('access-control-allow-origin'),
    'http://localhost:5173',
  );
  assert.deepEqual(await healthResponse.json(), { status: 'ok' });

  const rejectedResponse = await fetch(`${baseUrl}/health`, {
    headers: { Origin: 'https://unexpected.example' },
  });
  assert.equal(rejectedResponse.status, 403);
  assert.equal((await rejectedResponse.json()).code, 'ORIGIN_NOT_ALLOWED');
});
