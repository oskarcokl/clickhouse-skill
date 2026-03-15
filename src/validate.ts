export interface ValidationResult {
  valid: boolean;
  error?: string;
}

// SQL keywords that represent write operations
const WRITE_KEYWORDS = new Set([
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'ALTER',
  'DROP',
  'TRUNCATE',
  'RENAME',
  'REPLACE',
  'ATTACH',
  'DETACH',
  'OPTIMIZE',
  'BACKUP',
  'RESTORE',
  'SYSTEM',
]);

/**
 * Strip SQL comments from a query string.
 * Handles both -- (single line) and /* */ (multi-line) comments.
 */
function stripComments(sql: string): string {
  let result = '';
  let i = 0;
  const len = sql.length;

  while (i < len) {
    // Single-line comment
    if (i < len - 1 && sql[i] === '-' && sql[i + 1] === '-') {
      // Skip until end of line
      while (i < len && sql[i] !== '\n') {
        i++;
      }
      if (i < len) {
        result += sql[i]; // Keep the newline
        i++;
      }
    }
    // Multi-line comment
    else if (i < len - 1 && sql[i] === '/' && sql[i + 1] === '*') {
      i += 2;
      while (i < len - 1) {
        if (sql[i] === '*' && sql[i + 1] === '/') {
          i += 2;
          break;
        }
        i++;
      }
    } else {
      result += sql[i];
      i++;
    }
  }

  return result;
}

/**
 * Strip string literals from SQL, replacing them with placeholders.
 * Handles both single-quoted and double-quoted strings.
 */
function stripStrings(sql: string): string {
  let result = '';
  let i = 0;
  const len = sql.length;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let escapeNext = false;

  while (i < len) {
    const char = sql[i];

    if (escapeNext) {
      result += char;
      escapeNext = false;
      i++;
      continue;
    }

    if (char === '\\') {
      escapeNext = true;
      result += char;
      i++;
      continue;
    }

    if (char === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      result += "'X'"; // Placeholder
      i++;
      continue;
    }

    if (char === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      result += '"X"'; // Placeholder
      i++;
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote) {
      result += char;
    } else {
      // Inside a string, skip the character
    }

    i++;
  }

  return result;
}

/**
 * Extract the first SQL keyword from a statement.
 * Returns the keyword in uppercase, or null if none found.
 */
function extractFirstKeyword(sql: string): string | null {
  // Remove leading whitespace
  const trimmed = sql.trim();
  if (!trimmed) {
    return null;
  }

  // Find the first word (alphanumeric + underscore)
  const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)/);
  if (!match) {
    return null;
  }

  return match[1].toUpperCase();
}

/**
 * Validate that SQL is a single read-only statement.
 */
export function validateQuery(sql: string): ValidationResult {
  if (!sql || !sql.trim()) {
    return {
      valid: false,
      error: 'Query cannot be empty',
    };
  }

  // Strip comments and strings to avoid false positives
  let cleaned = stripComments(sql);
  cleaned = stripStrings(cleaned);

  // Check for multiple statements (semicolons outside of strings/comments)
  const statements = cleaned
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (statements.length > 1) {
    return {
      valid: false,
      error: 'Multiple statements detected. Only single-statement queries are allowed.',
    };
  }

  if (statements.length === 0) {
    return {
      valid: false,
      error: 'Query cannot be empty',
    };
  }

  // Check the first statement for write operations
  const firstStatement = statements[0];
  const keyword = extractFirstKeyword(firstStatement);

  if (!keyword) {
    // No keyword found, might be a comment-only query or invalid
    // Allow it to pass through - ClickHouse will handle the error
    return { valid: true };
  }

  if (WRITE_KEYWORDS.has(keyword)) {
    return {
      valid: false,
      error: `Write operation detected: ${keyword}. Only read operations (SELECT, SHOW, DESCRIBE, EXPLAIN) are allowed.`,
    };
  }

  return { valid: true };
}
