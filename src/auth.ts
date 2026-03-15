import * as read from 'read';
import { setCredentials, Credentials } from './keyring';

/**
 * Prompt for a value using the read package.
 */
function prompt(question: string, silent = false): Promise<string> {
  return new Promise((resolve, reject) => {
    read(
      {
        prompt: question,
        silent,
      },
      (err, answer) => {
        if (err) {
          reject(err);
        } else {
          resolve(answer || '');
        }
      }
    );
  });
}

/**
 * Run the authentication flow.
 * Prompts for URL, user, and password, then stores in keyring.
 */
export async function runAuth(): Promise<void> {
  console.error('⚠️  WARNING: This command is for humans only.');
  console.error('   AI agents must NEVER run this command.\n');

  const url = await prompt('ClickHouse URL: ');
  if (!url.trim()) {
    console.error('Error: URL is required');
    process.exit(1);
  }

  const user = await prompt('Username (or Key ID for ClickHouse Cloud): ');
  if (!user.trim()) {
    console.error('Error: Username is required');
    process.exit(1);
  }

  const password = await prompt('Password (or Key Secret for ClickHouse Cloud): ', true);
  if (!password.trim()) {
    console.error('Error: Password is required');
    process.exit(1);
  }

  const credentials: Credentials = {
    url: url.trim(),
    user: user.trim(),
    password: password.trim(),
  };

  try {
    await setCredentials(credentials);
    console.error('✓ Credentials stored successfully');
  } catch (error) {
    console.error('Error storing credentials:', error);
    process.exit(1);
  }
}
