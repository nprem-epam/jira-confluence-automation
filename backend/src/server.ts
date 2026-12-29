import { createApp } from './app.ts';
import { loadConfig } from './config.ts';

const config = loadConfig();
const app = createApp(config.allowedOrigins);
const server = app.listen(config.port, () => {
  console.info(`Backend listening on port ${config.port}.`);
});

server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(`Backend server failed to start (${error.code ?? 'unknown'}).`);
  process.exitCode = 1;
});

function shutdown(): void {
  server.close((error) => {
    if (error) {
      console.error('Backend server did not close cleanly.');
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);