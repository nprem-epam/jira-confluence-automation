export interface AppConfig {
  port: number;
  databaseUrl: string;
  allowedOrigins: string[];
}

function requiredSetting(
  env: NodeJS.ProcessEnv,
  name: string,
): string {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment setting: ${name}`);
  }
  return value;
}

function validateDatabaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  if (
    (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') ||
    !url.hostname ||
    url.pathname.length < 2
  ) {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  return value;
}

function parseAllowedOrigins(value: string): string[] {
  const origins = value.split(',').map((origin) => origin.trim());
  if (origins.some((origin) => !origin)) {
    throw new Error('APP_ALLOWED_ORIGINS must contain non-empty origins.');
  }

  for (const origin of origins) {
    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error('APP_ALLOWED_ORIGINS must contain valid HTTP(S) origins.');
    }

    if (
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      url.origin !== origin
    ) {
      throw new Error('APP_ALLOWED_ORIGINS must contain valid HTTP(S) origins.');
    }
  }

  return [...new Set(origins)];
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const portValue = env.PORT?.trim() || '3000';
  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 through 65535.');
  }

  return {
    port,
    databaseUrl: validateDatabaseUrl(requiredSetting(env, 'DATABASE_URL')),
    allowedOrigins: parseAllowedOrigins(
      requiredSetting(env, 'APP_ALLOWED_ORIGINS'),
    ),
  };
}
