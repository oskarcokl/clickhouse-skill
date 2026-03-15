import { getCredentials } from './keyring';
import { validateQuery } from './validate';

export type OutputFormat = 'json' | 'tsv' | 'csv';

const FORMAT_MAP: Record<OutputFormat, string> = {
  json: 'JSONEachRow',
  tsv: 'TabSeparated',
  csv: 'CSV',
};

/**
 * Check if a SQL query already contains a FORMAT clause.
 * Looks for FORMAT at the top level (not inside subqueries).
 */
function hasFormatClause(sql: string): boolean {
  // Simple check: look for FORMAT keyword near the end of the query
  // This is a heuristic - we're looking for top-level FORMAT
  const upper = sql.toUpperCase().trim();
  const formatMatch = upper.match(/\bFORMAT\s+(\w+)\s*$/);
  return formatMatch !== null;
}

/**
 * Append FORMAT clause to SQL if not already present.
 */
function ensureFormat(sql: string, format: OutputFormat): string {
  if (hasFormatClause(sql)) {
    return sql;
  }

  const clickhouseFormat = FORMAT_MAP[format];
  return `${sql.trim()}\nFORMAT ${clickhouseFormat}`;
}

/**
 * Execute a query against ClickHouse.
 */
export async function runQuery(
  query: string,
  format: OutputFormat = 'json',
  timeout: number = 60
): Promise<void> {
  // Get credentials
  const credentials = await getCredentials();
  if (!credentials) {
    console.error("No credentials found. Run 'clickhouse-skill auth' from the skill directory first.");
    process.exit(1);
  }

  // Validate query
  const validation = validateQuery(query);
  if (!validation.valid) {
    console.error(`Validation error: ${validation.error}`);
    process.exit(1);
  }

  // Ensure FORMAT clause
  const finalQuery = ensureFormat(query, format);

  // Build URL
  let url = credentials.url;
  if (!url.endsWith('/')) {
    url += '/';
  }

  // Build request body (form-urlencoded)
  const params = new URLSearchParams();
  params.append('query', finalQuery);
  params.append('max_execution_time', timeout.toString());

  // Create HTTP Basic Auth header
  const auth = Buffer.from(`${credentials.user}:${credentials.password}`).toString('base64');

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const responseText = await response.text();

    if (!response.ok) {
      // ClickHouse returns errors in the response body
      console.error(`ClickHouse error (${response.status}):`);
      console.error(responseText);
      process.exit(1);
    }

    // Success - output to stdout
    process.stdout.write(responseText);
  } catch (error) {
    console.error('HTTP error:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
