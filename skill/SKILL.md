---
name: clickhouse-skill
description: Query ClickHouse databases for analytics, funnels, and ad-hoc SQL. This skill learns and accumulates domain knowledge about the database being queried, so schema, semantics, and conventions are remembered across sessions. Use when working with ClickHouse databases, analytics queries, or data exploration.
---

# ClickHouse Skill

This skill enables AI agents to query ClickHouse databases and **learn about the database over time**. Unlike generic SQL clients, this skill maintains project-specific knowledge that accumulates across sessions—schema, semantics, conventions, working queries, and pitfalls—so you don't need to re-explain domain context every time.

## Installation

If the `clickhouse-skill` binary is missing, install it:

```bash
./skill/scripts/install.sh
```

This downloads the latest release for your platform from GitHub Releases.

## Setup (Human-Only)

**⚠️ IMPORTANT: This step is for humans only. AI agents must NEVER run the `auth` command.**

From the skill directory, run:

```bash
./clickhouse-skill auth
```

This prompts for:
- ClickHouse URL (e.g., `https://xxx.us-east-1.aws.clickhouse.cloud:8443` or `http://localhost:8123`)
- Username (or Key ID for ClickHouse Cloud)
- Password (or Key Secret for ClickHouse Cloud)

Credentials are stored in the OS keychain per project directory.

**Alternative:** Set environment variables:
- `CLICKHOUSE_URL`
- `CLICKHOUSE_USER`
- `CLICKHOUSE_PASSWORD`

## Usage

### Basic Query

```bash
./clickhouse-skill query --query "SELECT 1"
```

### Base64-Encoded Query (Recommended for Complex SQL)

For SQL with quotes, semicolons, or newlines, use base64 to avoid shell escaping issues:

```bash
./clickhouse-skill query --query-base64 "U0VMRUNUIDE="
```

### Output Formats

```bash
./clickhouse-skill query --query "SELECT * FROM table" --format json  # Default
./clickhouse-skill query --query "SELECT * FROM table" --format tsv
./clickhouse-skill query --query "SELECT * FROM table" --format csv
```

### Timeout

```bash
./clickhouse-skill query --query "SELECT * FROM table" --timeout 120
```

## Domain Knowledge Mandate

**MANDATORY:** Before writing any query, you MUST:

1. Read `skill/references/domain/index.md` (and linked docs) to understand this project's database structure
2. Read `skill/references/memory/index.md` to see reusable query patterns

This project's database knowledge lives in these files—do not ask the user to re-explain schema, conventions, or semantics. If domain docs don't exist yet (fresh install), treat as empty and create `index.md` on first self-reflection.

## Self-Reflection Protocol

**MANDATORY:** After every interaction with clickhouse-skill, output "Running Self-Reflection Protocol... [clickhouse-skill]" and work through each checkpoint:

### Checkpoint 1: Domain / Schema Discovery

Did we learn something new about this database's schema or semantics (tables, columns, event types, conventions)?

- **YES** → Update `skill/references/domain/` (schema.md, conventions.md, or new doc). Add/update index.
- **NO** → "No new domain knowledge. [clickhouse-skill]"

### Checkpoint 2: New Query Pattern

Was a SQL query used that is not in `skill/references/memory/`?

- **YES** → Create `skill/references/memory/<slug>.md` and add to index.
- **NO** → "No new query patterns. [clickhouse-skill]"

### Checkpoint 3: Errors

Did any CLI call fail or return unexpected results?

- **YES** → If not already covered by domain/pitfall docs, append to `skill/references/domain/pitfalls.md`.
- **NO** → "No errors. [clickhouse-skill]"

### Checkpoint 4: Done

"Self-Reflection Protocol complete. [clickhouse-skill]"

## ClickHouse SQL Quirks

### JSON Extraction

Use `simpleJSONExtract*` functions instead of `JSONExtract*` for better performance:

```sql
-- Good
SELECT simpleJSONExtractString(json_col, 'key') FROM table;

-- Avoid
SELECT JSONExtractString(json_col, 'key') FROM table;
```

### LEFT JOIN Behavior

ClickHouse returns `0` (not `NULL`) for missing values in some contexts:

```sql
-- Be aware: missing values may be 0, not NULL
SELECT t1.id, COALESCE(t2.value, 0) as value
FROM table1 t1
LEFT JOIN table2 t2 ON t1.id = t2.id;
```

### Date Filtering

Always use explicit date ranges to leverage partitioning:

```sql
-- Good: Uses partition pruning
SELECT * FROM events
WHERE datetime >= today() - 7
  AND datetime < today();

-- Less efficient: Full scan
SELECT * FROM events
WHERE datetime > now() - INTERVAL 7 DAY;
```

## Safety

- The CLI accepts **single-statement queries only** (rejects multiple statements)
- **Write operations are blocked client-side** (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, etc.)
- **Hard read-only enforcement** requires read-only ClickHouse credentials/settings on the server

## Query Memory

See `skill/references/memory/index.md` for reusable query patterns (same across projects).

## Domain Knowledge

See `skill/references/domain/index.md` for project-specific knowledge about this database (schema, conventions, pitfalls).
