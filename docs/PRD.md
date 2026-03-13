# Product Requirements Document: clickhouse-skill

**Version:** 0.1
**Status:** Draft
**Last Updated:** 2025-03-11
**Inspired by:** [linear-skill](https://github.com/mydnicq/linear-skill) and [You probably don't need MCP](https://tadejstanic.dev/blog/you-probably-dont-need-mcp/)

---

## 1. Overview

### 1.1 Purpose

**clickhouse-skill** is an agent skill that enables AI agents to **read** data from ClickHouse databases and—critically—**learn and remember domain knowledge about the database being queried**. It provides a simple, self-contained interface for running single-statement, read-focused SQL queries, plus a project-specific knowledge base that accumulates schema, semantics, and conventions so the agent doesn't need domain context re-explained every session. **The CLI blocks obvious write operations client-side, but hard read-only enforcement requires read-only ClickHouse credentials/settings.**

### 1.2 Primary Value: Learning About the Database

The main point of clickhouse-skill is that it **learns about the database it is querying**. Unlike a generic SQL client, the skill maintains project-specific memory that grows over time:

| What it learns | Why it matters |
|----------------|----------------|
| **Schema** | Tables, columns, types—so the agent doesn't re-run `DESCRIBE` every session. |
| **Semantics** | What columns *mean* (e.g., `e='Purchase'` = conversion, `value` = seconds for time-on-site but euros for cart events). |
| **Conventions** | How this project structures data (event tables, partitioning, required filters like `datetime >= today() - N`). |
| **Working queries** | Patterns that succeeded; the agent reuses instead of reconstructing. |
| **Pitfalls** | What failed and why—so the same mistakes aren't repeated. |

New sessions benefit from everything prior sessions learned. No need to paste schema docs or explain "our funnel stages are X, Y, Z" repeatedly.

### 1.3 Additional Motivation

- **No MCP overhead:** A single binary is simpler than managing a separate server process and websocket connections.
- **Agent-first design:** Output formats, error handling, and documentation are tailored for AI consumption.
- **ClickHouse-specific guidance:** SQL quirks (e.g., `simpleJSONExtract*`, LEFT JOIN 0 vs NULL) are embedded so agents avoid common pitfalls.

### 1.4 Target Users

- **Primary:** AI agents (Cursor, Claude Codex, Codex, etc.) that need to query ClickHouse for analytics, funnels, segmentation, or ad-hoc SQL—and should accumulate project knowledge across sessions.
- **Secondary:** Humans running quick queries or debugging from the terminal.

---

## 2. Goals and Non-Goals

### 2.1 Goals

| Goal | Description |
|------|-------------|
| **Project-specific knowledge base** | The skill accumulates schema, semantics, conventions, queries, and pitfalls **per project**. Each session builds on prior learning; domain knowledge is not re-explained. |
| **Binary distribution** | Ship a single executable per platform. No Node/Bun/Deno runtime required on the user machine. |
| **OS credential storage** | Store connection credentials in the OS keychain (macOS Keychain, Windows Credential Manager, Linux keyutils/Secret Service). |
| **Per-directory auth** | Different projects can use different ClickHouse endpoints and credentials. |
| **Simple query interface** | Run raw SQL. Support multiple output formats (JSON, TSV, CSV). |
| **Agent skill packaging** | Distribute as a skill with install script, usage docs, memory structure, and self-reflection protocol. |
| **ClickHouse-aware** | Document SQL quirks (e.g., `simpleJSONExtract*`, LEFT JOIN 0 vs NULL) and provide reusable query templates. |
| **Read-focused safety** | The CLI accepts a single SQL statement, blocks obvious write operations client-side, and is safest when used with read-only ClickHouse credentials/settings. |

### 2.2 Non-Goals

| Non-Goal | Rationale |
|----------|-----------|
| Write workflows | Out of scope. The tool is for read-oriented analytics only; client-side validation blocks obvious write operations, but hard enforcement belongs on the server. |
| MCP server support | Out of scope; design is explicitly "no MCP." |
| Native protocol | HTTP interface is sufficient and more portable. |
| Schema introspection UI | Agents can run `SHOW TABLES`, `DESCRIBE table` via SQL. |
| Connection pooling or long-lived sessions | Stateless, request-per-invocation model. |
| Support for non-HTTP ClickHouse interfaces | HTTP only. |

---

## 3. User Stories

### 3.1 Authentication (Human-Only)

| ID | Story | Acceptance Criteria |
|----|-------|---------------------|
| A1 | As a human, I can store ClickHouse credentials in the OS keychain so that I don't type them in every session. | `clickhouse-skill auth` prompts for URL, user, and password; stores them per directory in the OS credential store. |
| A2 | As a human, I can use different credentials per project so that I can work with multiple ClickHouse instances. | Service name includes canonical project skill directory path. |
| A3 | As a human, I am warned that `auth` is for humans only so that agents don't accidentally prompt for credentials. | Help text explicitly states: "AI agents must NEVER run this command." |

### 3.2 Query Execution (Agents and Humans)

| ID | Story | Acceptance Criteria |
|----|-------|---------------------|
| Q1 | As an agent, I can run a raw SQL query against ClickHouse and get JSON output so that I can parse and reason about results. | `clickhouse-skill query --query "SELECT 1"` returns JSON (default) to stdout. |
| Q2 | As an agent, I can pass a base64-encoded query to avoid shell escaping issues so that complex SQL works reliably. | `clickhouse-skill query --query-base64 <base64>` decodes and executes. |
| Q3 | As an agent, I can request TSV or CSV output when needed so that I can interoperate with other tools. | `--format tsv` or `--format csv` changes output. |
| Q4 | As an agent, I see full error details on failure so that I can debug and adjust queries. | HTTP and ClickHouse errors go to stderr; exit code 1 on failure. |
| Q5 | As an agent (or human), I am protected from obvious accidental write operations when using the CLI for analytics. | The CLI rejects multi-statement input and obvious write statements (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, etc.) before execution with a clear error. Hard enforcement requires read-only ClickHouse credentials/settings. |

### 3.3 Schema and Discovery (Agents)

| ID | Story | Acceptance Criteria |
|----|-------|---------------------|
| S1 | As an agent, I can list databases and tables so that I can explore the schema. | Documented queries: `SHOW DATABASES`, `SHOW TABLES FROM db`, `DESCRIBE db.table`. |
| S2 | As an agent, I can get approximate row counts without full scans so that I can reason about data volume. | Documented: `system.parts` pattern in skill memory. |
| S3 | As an agent, I can record schema and semantics I discover so that future sessions don't need to re-discover. | Self-reflection protocol includes "schema/domain discovery" checkpoint; agents write to `references/domain/` when they learn new structure. |

### 3.4 Skill Distribution and Knowledge Accumulation (Agents)

| ID | Story | Acceptance Criteria |
|----|-------|---------------------|
| D1 | As an agent, I can install the binary via a script so that I don't need manual download. | `scripts/install.sh` detects OS/arch and downloads from GitHub Releases. |
| D2 | As an agent, I read existing project knowledge before querying so that I don't ask for or reconstruct domain context. | Skill mandates: read `references/memory/index.md` AND `references/domain/` before writing any query. |
| D3 | As an agent, I record new schema, semantics, queries, and pitfalls after each run so that knowledge accumulates. | Self-reflection protocol: Checkpoint 1 (domain/schema discovery), Checkpoint 2 (new query patterns), Checkpoint 3 (errors), Checkpoint 4 (done). |

---

## 4. Functional Requirements

### 4.1 CLI Commands

| Command | Description | Args |
|---------|-------------|------|
| `auth` | Store/update credentials in OS keychain (human-only). | None; prompts for URL, user, password. |
| `query` | Execute a single, read-focused SQL query (SELECT, SHOW, DESCRIBE, etc.). Multi-statement input and obvious write operations are rejected client-side. Default timeout: 60s. | `--query` \| `--query-base64` (required), `--format` (default: json), `--timeout` (optional, seconds) |

### 4.2 Authentication Model

**Stored credentials:**

- **URL** — ClickHouse HTTP endpoint (e.g., `https://xxx.us-east-1.aws.clickhouse.cloud:8443` or `http://localhost:8123`).
- **User** — Username (or Key ID for ClickHouse Cloud).
- **Password** — Password (or Key Secret for ClickHouse Cloud).

**Storage:**

- Service name: `clickhouse-skill:{canonical_project_skill_directory}`.
- Single entry per service: JSON blob `{ "url": "...", "user": "...", "password": "..." }` (atomic updates).

### 4.3 Query Execution

- **Single-statement only:** Accept exactly one SQL statement per invocation. Reject multi-statement input with a clear error to stderr and exit 1.
- **Client-side safety validation:** Use lightweight SQL tokenization/classification to skip comments and string literals, identify the top-level statement, and reject obvious write operations (`INSERT`, `UPDATE`, `DELETE`, `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `RENAME`, `REPLACE`, etc.). This is a product guardrail, not a hard security boundary.
- **Read-only guarantee boundary:** The CLI provides best-effort client-side protection. Hard enforcement of read-only behavior requires read-only ClickHouse credentials/settings.
- **Query timeout:** Default 60 seconds. Pass `max_execution_time=60` to ClickHouse (or via `--timeout` if overridable). Queries exceeding the limit are aborted by the server.
- **HTTP method:** POST (ClickHouse HTTP interface uses POST for all queries).
- **Request:** `POST {url}/`. Send query in body (form-urlencoded: `query=...`).
- **TLS:** Always verify HTTPS certificates. No option to skip verification—secure by default.
- **Authentication:** HTTP Basic Auth (`user:password`).
- **Output format:** If the query already contains a top-level `FORMAT` clause, preserve it as-is. Otherwise, append `FORMAT <format>` based on `--format`. No HTTP params or headers—format is controlled solely via the SQL `FORMAT` clause.
- **Response:** Full response body to stdout; errors to stderr; exit code 1 on failure.
- **No credentials:** If keyring has no entry for this directory, error: `No credentials found. Run 'clickhouse-skill auth' from the skill directory first.`

### 4.4 Output Formats

The `--format` flag maps to ClickHouse's native `FORMAT` clause. If the query already specifies a top-level `FORMAT`, the CLI preserves it; otherwise it appends one:

| `--format` | ClickHouse `FORMAT` | Use Case |
|------------|--------------------|----------|
| `json` (default) | `JSONEachRow` | Agents parsing structured data; one JSON object per line. |
| `tsv` | `TabSeparated` | Tab-separated; common for CLI pipelines. |
| `csv` | `CSV` | Spreadsheet compatibility. |

---

## 5. Technical Specification

### 5.1 Language and Runtime

- **Language:** TypeScript.
- **Binary compilation:** **Bun** (`bun build --compile`).

### 5.2 Dependencies

| Package | Purpose |
|---------|---------|
| `commander`| CLI parsing  |
| `keytar` | OS credential storage |
| `read` | Interactive prompts for auth (URL, user, password). Password uses `{ silent: true }`; URL and user use visible `read()`. Wrap callback in Promise for async/await. |
| Native `fetch` (Bun built-in) | HTTP requests. No additional dependency. |

### 5.3 Credential Storage

- **keytar:** `getPassword`, `setPassword` — API matches Rust keyring.
- **Service:** `clickhouse-skill:{canonical_project_skill_directory}`.
- **Account:** `credentials` (or similar) — store JSON `{ url, user, password }`.

**Fallback:** If keytar fails (e.g., Linux without libsecret), support `CLICKHOUSE_URL`, `CLICKHOUSE_USER`, `CLICKHOUSE_PASSWORD` env vars. Precedence: keyring first, then env. Document libsecret install for Linux.

### 5.4 Project Structure

```
clickhouse-skill/
├── src/
│   ├── index.ts          # Entry, CLI dispatch
│   ├── auth.ts           # Auth flow, keyring, prompts (URL, user, password)
│   ├── query.ts          # Query execution, HTTP, format appending
│   ├── validate.ts       # Single-statement validation, lightweight SQL classification
│   └── keyring.ts        # Keyring service name, get/set
├── skill/
│   ├── SKILL.md
│   ├── scripts/
│   │   └── install.sh
│   └── references/
│       ├── memory/           # Reusable query templates
│       │   ├── index.md
│       │   ├── show_databases.md
│       │   ├── system_parts.md
│       │   └── ...
│       └── domain/           # Project-specific knowledge (agent-maintained)
│           ├── index.md      # Index of all domain docs
│           ├── schema.md     # Tables, columns, meanings (discovered & recorded)
│           ├── conventions.md  # Required filters, partitioning, event semantics
│           └── pitfalls.md   # Project-specific gotchas
├── package.json
├── tsconfig.json
├── docs/
│   └── PRD.md
└── README.md
```

**Key distinction:** `references/memory/` holds generic query patterns (same across projects). `references/domain/` holds **project-specific** knowledge about the database being queried—schema, semantics, conventions—and is built up by the agent over time.

### 5.5 Build and Release

- **Build:** `bun run build` → `bun build ./src/index.ts --compile --outfile clickhouse-skill`.
- **Cross-compile:** Matrix similar to linear-skill:
  - Linux amd64
  - macOS arm64, amd64
  - Windows amd64
- **CI:** GitHub Actions on `v*` tags; upload artifacts; create Release.
- **Install script:** Same pattern as linear-skill: `install.sh` fetches latest release by tag.

---

## 6. Skill Content Requirements

### 6.1 SKILL.md Must Include

- **Description:** When to use (ClickHouse, analytics, SQL, funnels, etc.); emphasize that the skill **learns about the database** so domain knowledge accumulates.
- **Installation:** Run `scripts/install.sh` if binary missing.
- **Setup (human only):** `./clickhouse-skill auth` from skill directory. The skill and CLI are installed together per project; no global binary install is assumed.
- **Usage:** `query --query`, `query --query-base64`, `--format`, `--timeout`. The CLI accepts exactly one SQL statement per invocation and is intended for read-focused queries (SELECT, SHOW, DESCRIBE, EXPLAIN).
- **Shell pitfalls:** Prefer base64 for SQL with quotes, semicolons, newlines.
- **Domain knowledge mandate:** MUST read `references/domain/index.md` (and linked docs) AND `references/memory/index.md` **before** writing any query. This project's database knowledge lives here—do not ask the user to re-explain. If domain docs don't exist yet (fresh install), treat as empty and create `index.md` on first self-reflection.
- **Self-reflection protocol:** 4 checkpoints—domain discovery, new queries, errors, done (see §6.4).
- **ClickHouse SQL quirks:** Reference or embed content from clickhouse-analytics skill (e.g., `simpleJSONExtract*`, LEFT JOIN 0 vs NULL, date filtering, etc.).

### 6.2 Query Memory Structure (`references/memory/`)

Generic, reusable query patterns (same across projects). Each `references/memory/<slug>.md`:

- Title
- One-line description
- SQL block (decoded)
- Bash command example

Index in `references/memory/index.md` as a table.

### 6.3 Domain Knowledge Structure (`references/domain/`)

**Project-specific** knowledge accumulated by the agent. Agents MUST read before querying and MUST update when they discover new structure.

| File | Purpose | Example content |
|------|---------|------------------|
| `index.md` | Index and quick reference | Links to schema, conventions, pitfalls. "Start here." |
| `schema.md` | Tables, columns, semantics | `events` has `e` (event type), `value` (varies by event), `json_col` (payload). Purchase = `e='Purchase'`. |
| `conventions.md` | How this project structures data | Always filter `datetime >= today() - N`. Use `database.table`. `value` semantics per event type. |
| `pitfalls.md` | Project-specific gotchas | "Our JSON uses `simpleJSONExtractFloat`, not `JSONExtract`." "LEFT JOIN returns 0, not NULL." |

Initially empty or minimal. Grows as the agent explores and records discoveries. **Schema sync:** Reactive only (update on discovery or error); no proactive `DESCRIBE`/`SHOW TABLES` reconciliation.

### 6.4 Self-Reflection Protocol (4 Checkpoints)

**MANDATORY:** After every interaction with clickhouse-skill, output "Running Self-Reflection Protocol... [clickhouse-skill]" and work through each checkpoint.

1. **Domain / schema discovery** — Did we learn something new about this database's schema or semantics (tables, columns, event types, conventions)?
   - **YES** → Update `references/domain/` (schema.md, conventions.md, or new doc). Add/update index.
   - **NO** → "No new domain knowledge. [clickhouse-skill]"

2. **New query pattern** — Was a SQL query used that is not in `references/memory/`?
   - **YES** → Create `references/memory/<slug>.md` and add to index.
   - **NO** → "No new query patterns. [clickhouse-skill]"

3. **Errors** — Did any CLI call fail or return unexpected results?
   - **YES** → If not already covered by domain/pitfall docs, append to `references/domain/pitfalls.md`.
   - **NO** → "No errors. [clickhouse-skill]"

4. **Done** — "Self-Reflection Protocol complete. [clickhouse-skill]"

### 6.5 Initial Query Library (`references/memory/`)

| Query | Description |
|-------|-------------|
| `show_databases` | List databases |
| `show_tables` | List tables in a database |
| `describe_table` | Column schema for a table |
| `system_parts` | Approximate row counts without full scan |
| `connectivity_test` | Basic connectivity test (e.g., `SELECT 1`) |

---

## 7. Success Metrics

| Metric | Target |
|--------|--------|
| **Knowledge accumulation** | After 3+ sessions, agent can answer schema/domain questions from `references/domain/` without re-querying or user input. |
| Binary size | < 80 MB (Bun) |
| Cold start | < 500 ms to first output |
| Cross-platform | macOS, Linux, Windows supported |
| Skill adoption | Agent can install, auth (human), and run query in < 5 minutes |

---

## 8. Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| keytar native deps on Linux | Document libsecret install; consider pure-JS fallback with env vars. |
| Bun compile edge cases | Test on all target platforms before first release. |
| **Client-side validation gaps** | Lightweight classification may still miss edge cases in ClickHouse SQL. Mitigation: reject multi-statement input, block obvious write operations client-side, and document that true read-only enforcement requires read-only ClickHouse credentials/settings. |
| ClickHouse Cloud vs self-hosted auth | Both use HTTP Basic; URL format differs—document both in skill. |
| Large result sets | Intentionally deferred in v1. Timeout is the only built-in guardrail; document that users should keep queries bounded. |
| **Domain docs go stale** | Schema changes (new columns, renamed tables) make recorded knowledge incorrect. Mitigation: self-reflection checkpoint 1 encourages updates when queries fail; consider periodic "verify schema" hint in skill. |

---

## 9. Open Questions

_None._

---

## 10. Appendix: ClickHouse HTTP Quick Reference

- **Endpoint:** `http(s)://host:port/` (default HTTP: 8123, HTTPS: 8443).
- **Query:** POST body form-urlencoded: `query=SELECT 1`, `max_execution_time=60` (or `--timeout`).
- **Auth:** HTTP Basic: `Authorization: Basic <base64(user:password)>`.
- **Format:** CLI preserves an existing top-level `FORMAT` clause; otherwise it appends `FORMAT JSONEachRow` (or TabSeparated/CSV per `--format`).
- **ClickHouse Cloud:** Use HTTPS endpoint, Key ID as user, Key Secret as password.
