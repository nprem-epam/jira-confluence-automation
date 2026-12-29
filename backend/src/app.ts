import { randomUUID } from 'node:crypto';
import express from 'express';

export function createApp(allowedOrigins: readonly string[]) {
  const app = express();
  app.disable('x-powered-by');

  app.use((request, response, next) => {
    const origin = request.get('origin');
    if (!origin) {
      return next();
    }

    if (!allowedOrigins.includes(origin)) {
      return response.status(403).json({
        code: 'ORIGIN_NOT_ALLOWED',
        message: 'This origin is not allowed.',
        requestId: randomUUID(),
      });
    }

    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    response.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, X-CSRF-Token',
    );

    if (request.method === 'OPTIONS') {
      return response.sendStatus(204);
    }

    return next();
  });

  app.get('/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  return app;
}