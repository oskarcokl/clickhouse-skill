import * as keytar from 'keytar';
import * as path from 'path';

export interface Credentials {
  url: string;
  user: string;
  password: string;
}

const SERVICE_PREFIX = 'clickhouse-skill';

/**
 * Get the canonical absolute path of the current working directory.
 * This is used to create per-project credential storage.
 */
function getCanonicalProjectPath(): string {
  const cwd = process.cwd();
  return path.resolve(cwd);
}

/**
 * Get the service name for keyring storage.
 * Format: clickhouse-skill:{canonical_project_path}
 */
function getServiceName(): string {
  const projectPath = getCanonicalProjectPath();
  return `${SERVICE_PREFIX}:${projectPath}`;
}

const ACCOUNT_NAME = 'credentials';

/**
 * Get credentials from keyring or environment variables.
 * Precedence: keyring first, then env vars.
 */
export async function getCredentials(): Promise<Credentials | null> {
  const serviceName = getServiceName();

  // Try keyring first
  try {
    const stored = await keytar.getPassword(serviceName, ACCOUNT_NAME);
    if (stored) {
      return JSON.parse(stored) as Credentials;
    }
  } catch (error) {
    // keytar may fail on Linux without libsecret, fall through to env vars
  }

  // Fallback to environment variables
  const url = process.env.CLICKHOUSE_URL;
  const user = process.env.CLICKHOUSE_USER;
  const password = process.env.CLICKHOUSE_PASSWORD;

  if (url && user && password) {
    return { url, user, password };
  }

  return null;
}

/**
 * Store credentials in keyring.
 * @param credentials - The credentials to store
 */
export async function setCredentials(credentials: Credentials): Promise<void> {
  const serviceName = getServiceName();
  const json = JSON.stringify(credentials);
  await keytar.setPassword(serviceName, ACCOUNT_NAME, json);
}

/**
 * Delete credentials from keyring.
 */
export async function deleteCredentials(): Promise<boolean> {
  const serviceName = getServiceName();
  return await keytar.deletePassword(serviceName, ACCOUNT_NAME);
}
