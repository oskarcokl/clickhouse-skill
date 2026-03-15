#!/usr/bin/env bun

import { Command } from 'commander';
import { runAuth } from './auth';
import { runQuery, OutputFormat } from './query';

const program = new Command();

program
  .name('clickhouse-skill')
  .description('Agent skill for querying ClickHouse databases with accumulated domain knowledge')
  .version('0.1.0');

program
  .command('auth')
  .description('Store ClickHouse credentials in OS keychain (human-only)')
  .action(async () => {
    await runAuth();
  });

program
  .command('query')
  .description('Execute a read-only SQL query against ClickHouse')
  .option('--query <sql>', 'SQL query to execute')
  .option('--query-base64 <base64>', 'Base64-encoded SQL query')
  .option('--format <format>', 'Output format: json, tsv, or csv', 'json')
  .option('--timeout <seconds>', 'Query timeout in seconds', '60')
  .action(async (options) => {
    // Validate that exactly one of --query or --query-base64 is provided
    if (!options.query && !options.queryBase64) {
      console.error('Error: Either --query or --query-base64 must be provided');
      process.exit(1);
    }

    if (options.query && options.queryBase64) {
      console.error('Error: Cannot specify both --query and --query-base64');
      process.exit(1);
    }

    // Decode query
    let query: string;
    if (options.queryBase64) {
      try {
        query = Buffer.from(options.queryBase64, 'base64').toString('utf-8');
      } catch (error) {
        console.error('Error: Invalid base64 encoding');
        process.exit(1);
      }
    } else {
      query = options.query;
    }

    // Validate format
    const format = options.format as OutputFormat;
    if (!['json', 'tsv', 'csv'].includes(format)) {
      console.error('Error: --format must be one of: json, tsv, csv');
      process.exit(1);
    }

    // Parse timeout
    const timeout = parseInt(options.timeout, 10);
    if (isNaN(timeout) || timeout <= 0) {
      console.error('Error: --timeout must be a positive integer');
      process.exit(1);
    }

    await runQuery(query, format, timeout);
  });

// Parse arguments
program.parse();
