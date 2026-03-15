# QA Plan: clickhouse-skill

**Version:** 1.0  
**Date:** 2025-03-15  
**Status:** Draft

This QA plan tests all user stories from the PRD to ensure the clickhouse-skill implementation meets acceptance criteria.

---

## Test Environment Setup

### Prerequisites

- [ ] ClickHouse instance (local or cloud) with test database
- [ ] Test database with sample tables and data
- [ ] Access to OS keychain/keyring (macOS Keychain, Windows Credential Manager, or Linux libsecret)
- [ ] Binary built for target platform (`bun run build`)
- [ ] Git repository with skill directory structure

### Test Data

Create a test database with:
- Sample tables (e.g., `events`, `users`, `products`)
- Tables with various column types (String, Int64, DateTime, JSON)
- Sample data rows for querying

---

## 1. Authentication User Stories

### A1: Store Credentials in OS Keychain

**User Story:** As a human, I can store ClickHouse credentials in the OS keychain so that I don't type them in every session.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| A1.1 | Basic auth flow | 1. Run `./clickhouse-skill auth`<br>2. Enter valid URL<br>3. Enter username<br>4. Enter password | Credentials stored successfully; "✓ Credentials stored successfully" message | ⬜ |
| A1.2 | Empty URL rejection | 1. Run `./clickhouse-skill auth`<br>2. Press Enter for URL (empty) | Error: "URL is required"; exit code 1 | ⬜ |
| A1.3 | Empty username rejection | 1. Run `./clickhouse-skill auth`<br>2. Enter URL<br>3. Press Enter for username (empty) | Error: "Username is required"; exit code 1 | ⬜ |
| A1.4 | Empty password rejection | 1. Run `./clickhouse-skill auth`<br>2. Enter URL and username<br>3. Press Enter for password (empty) | Error: "Password is required"; exit code 1 | ⬜ |
| A1.5 | Password input is hidden | 1. Run `./clickhouse-skill auth`<br>2. Enter password | Password input is not visible (silent mode) | ⬜ |
| A1.6 | Credentials persist after auth | 1. Run `./clickhouse-skill auth` and store credentials<br>2. Run `./clickhouse-skill query --query "SELECT 1"` | Query executes successfully without re-entering credentials | ⬜ |
| A1.7 | Update existing credentials | 1. Run `./clickhouse-skill auth` with credentials A<br>2. Run `./clickhouse-skill auth` again with credentials B<br>3. Run query | Query uses credentials B (new credentials) | ⬜ |

**Acceptance Criteria Verification:**
- ✅ `clickhouse-skill auth` prompts for URL, user, and password
- ✅ Credentials stored per directory in OS credential store
- ✅ Credentials can be retrieved and used for queries

---

### A2: Different Credentials Per Project

**User Story:** As a human, I can use different credentials per project so that I can work with multiple ClickHouse instances.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| A2.1 | Per-directory isolation | 1. In project A: `./clickhouse-skill auth` with credentials A<br>2. In project B: `./clickhouse-skill auth` with credentials B<br>3. In project A: run query | Query uses credentials A (not B) | ⬜ |
| A2.2 | Service name includes path | 1. Store credentials in project A<br>2. Inspect keyring entry | Service name contains canonical path to project A | ⬜ |
| A2.3 | Multiple projects simultaneously | 1. Store credentials in 3 different project directories<br>2. Run queries from each | Each project uses its own credentials | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Service name includes canonical project skill directory path
- ✅ Different projects can have different credentials
- ✅ Credentials are isolated per project directory

---

### A3: Human-Only Warning

**User Story:** As a human, I am warned that `auth` is for humans only so that agents don't accidentally prompt for credentials.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| A3.1 | Warning message displayed | 1. Run `./clickhouse-skill auth` | Warning message: "⚠️ WARNING: This command is for humans only. AI agents must NEVER run this command." | ⬜ |
| A3.2 | Help text includes warning | 1. Run `./clickhouse-skill auth --help` | Help text explicitly states: "AI agents must NEVER run this command" | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Help text explicitly states: "AI agents must NEVER run this command"
- ✅ Warning displayed when auth command runs

---

## 2. Query Execution User Stories

### Q1: Raw SQL Query with JSON Output

**User Story:** As an agent, I can run a raw SQL query against ClickHouse and get JSON output so that I can parse and reason about results.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| Q1.1 | Basic SELECT query | 1. Run `./clickhouse-skill query --query "SELECT 1"` | JSON output (JSONEachRow format) to stdout | ⬜ |
| Q1.2 | SELECT with data | 1. Run `./clickhouse-skill query --query "SELECT * FROM events LIMIT 5"` | JSON array/objects (one per line) to stdout | ⬜ |
| Q1.3 | JSON format is default | 1. Run `./clickhouse-skill query --query "SELECT 1"` (no --format) | Output is JSONEachRow format | ⬜ |
| Q1.4 | JSONEachRow format | 1. Run query with JSON output | Each row is a separate JSON object on its own line | ⬜ |
| Q1.5 | Query with WHERE clause | 1. Run `./clickhouse-skill query --query "SELECT * FROM events WHERE id = 1"` | Returns filtered JSON results | ⬜ |
| Q1.6 | Query with JOIN | 1. Run query with LEFT JOIN | Returns JSON results with joined data | ⬜ |

**Acceptance Criteria Verification:**
- ✅ `clickhouse-skill query --query "SELECT 1"` returns JSON (default) to stdout
- ✅ Output is valid JSONEachRow format (one JSON object per line)
- ✅ Results are parseable and structured

---

### Q2: Base64-Encoded Query

**User Story:** As an agent, I can pass a base64-encoded query to avoid shell escaping issues so that complex SQL works reliably.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| Q2.1 | Base64 query execution | 1. Encode "SELECT 1" to base64: "U0VMRUNUIDE="<br>2. Run `./clickhouse-skill query --query-base64 "U0VMRUNUIDE="` | Query executes and returns JSON results | ⬜ |
| Q2.2 | Base64 with quotes | 1. Encode `SELECT * FROM events WHERE name = 'test'` to base64<br>2. Run with --query-base64 | Query executes correctly (quotes preserved) | ⬜ |
| Q2.3 | Base64 with newlines | 1. Encode multi-line query to base64<br>2. Run with --query-base64 | Query executes correctly (newlines preserved) | ⬜ |
| Q2.4 | Invalid base64 rejection | 1. Run `./clickhouse-skill query --query-base64 "invalid!!!"` | Error: "Invalid base64 encoding"; exit code 1 | ⬜ |
| Q2.5 | Both flags error | 1. Run `./clickhouse-skill query --query "SELECT 1" --query-base64 "U0VMRUNUIDE="` | Error: "Cannot specify both --query and --query-base64"; exit code 1 | ⬜ |
| Q2.6 | Neither flag error | 1. Run `./clickhouse-skill query` | Error: "Either --query or --query-base64 must be provided"; exit code 1 | ⬜ |

**Acceptance Criteria Verification:**
- ✅ `clickhouse-skill query --query-base64 <base64>` decodes and executes
- ✅ Base64 encoding preserves special characters (quotes, newlines, semicolons)
- ✅ Invalid base64 is rejected with clear error

---

### Q3: TSV and CSV Output Formats

**User Story:** As an agent, I can request TSV or CSV output when needed so that I can interoperate with other tools.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| Q3.1 | TSV format | 1. Run `./clickhouse-skill query --query "SELECT 1, 'test'" --format tsv` | Tab-separated output to stdout | ⬜ |
| Q3.2 | CSV format | 1. Run `./clickhouse-skill query --query "SELECT 1, 'test'" --format csv` | Comma-separated output to stdout | ⬜ |
| Q3.3 | Invalid format rejection | 1. Run `./clickhouse-skill query --query "SELECT 1" --format xml` | Error: "--format must be one of: json, tsv, csv"; exit code 1 | ⬜ |
| Q3.4 | Format preserved if in query | 1. Run `./clickhouse-skill query --query "SELECT 1 FORMAT CSV" --format json` | Output is CSV (query FORMAT takes precedence) | ⬜ |
| Q3.5 | Format appended if not in query | 1. Run `./clickhouse-skill query --query "SELECT 1" --format csv` | Query becomes "SELECT 1\nFORMAT CSV" | ⬜ |

**Acceptance Criteria Verification:**
- ✅ `--format tsv` produces TabSeparated output
- ✅ `--format csv` produces CSV output
- ✅ Invalid formats are rejected
- ✅ Existing FORMAT clause in query is preserved

---

### Q4: Full Error Details

**User Story:** As an agent, I see full error details on failure so that I can debug and adjust queries.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| Q4.1 | SQL syntax error | 1. Run `./clickhouse-skill query --query "SELECT FROM table"` | ClickHouse error message to stderr; exit code 1 | ⬜ |
| Q4.2 | Table not found | 1. Run `./clickhouse-skill query --query "SELECT * FROM nonexistent"` | Error details to stderr; exit code 1 | ⬜ |
| Q4.3 | Invalid credentials | 1. Use wrong password in credentials<br>2. Run query | HTTP 401 error to stderr; exit code 1 | ⬜ |
| Q4.4 | Connection error | 1. Use invalid URL<br>2. Run query | Connection error to stderr; exit code 1 | ⬜ |
| Q4.5 | HTTP error details | 1. Trigger HTTP error (e.g., 500) | Full HTTP error response to stderr | ⬜ |
| Q4.6 | Error on stdout, results on stdout | 1. Run query that fails | Errors go to stderr; successful results go to stdout | ⬜ |

**Acceptance Criteria Verification:**
- ✅ HTTP and ClickHouse errors go to stderr
- ✅ Exit code 1 on failure
- ✅ Error messages are detailed and actionable
- ✅ Successful results go to stdout

---

### Q5: Write Operation Protection

**User Story:** As an agent (or human), I am protected from obvious accidental write operations when using the CLI for analytics.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| Q5.1 | INSERT rejection | 1. Run `./clickhouse-skill query --query "INSERT INTO table VALUES (1)"` | Error: "Write operation detected: INSERT"; exit code 1 | ⬜ |
| Q5.2 | UPDATE rejection | 1. Run `./clickhouse-skill query --query "UPDATE table SET x=1"` | Error: "Write operation detected: UPDATE"; exit code 1 | ⬜ |
| Q5.3 | DELETE rejection | 1. Run `./clickhouse-skill query --query "DELETE FROM table"` | Error: "Write operation detected: DELETE"; exit code 1 | ⬜ |
| Q5.4 | CREATE rejection | 1. Run `./clickhouse-skill query --query "CREATE TABLE test"` | Error: "Write operation detected: CREATE"; exit code 1 | ⬜ |
| Q5.5 | ALTER rejection | 1. Run `./clickhouse-skill query --query "ALTER TABLE test ADD COLUMN x"` | Error: "Write operation detected: ALTER"; exit code 1 | ⬜ |
| Q5.6 | DROP rejection | 1. Run `./clickhouse-skill query --query "DROP TABLE test"` | Error: "Write operation detected: DROP"; exit code 1 | ⬜ |
| Q5.7 | TRUNCATE rejection | 1. Run `./clickhouse-skill query --query "TRUNCATE TABLE test"` | Error: "Write operation detected: TRUNCATE"; exit code 1 | ⬜ |
| Q5.8 | Multi-statement rejection | 1. Run `./clickhouse-skill query --query "SELECT 1; SELECT 2"` | Error: "Multiple statements detected"; exit code 1 | ⬜ |
| Q5.9 | SELECT allowed | 1. Run `./clickhouse-skill query --query "SELECT 1"` | Query executes successfully | ⬜ |
| Q5.10 | SHOW allowed | 1. Run `./clickhouse-skill query --query "SHOW DATABASES"` | Query executes successfully | ⬜ |
| Q5.11 | DESCRIBE allowed | 1. Run `./clickhouse-skill query --query "DESCRIBE table"` | Query executes successfully | ⬜ |
| Q5.12 | EXPLAIN allowed | 1. Run `./clickhouse-skill query --query "EXPLAIN SELECT 1"` | Query executes successfully | ⬜ |
| Q5.13 | Write keyword in string literal | 1. Run `./clickhouse-skill query --query "SELECT 'INSERT INTO test' as query"` | Query executes (INSERT is in string, not actual operation) | ⬜ |
| Q5.14 | Write keyword in comment | 1. Run `./clickhouse-skill query --query "-- INSERT comment\nSELECT 1"` | Query executes (INSERT is in comment) | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Multi-statement input is rejected with clear error
- ✅ Obvious write statements (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, etc.) are rejected
- ✅ Read operations (SELECT, SHOW, DESCRIBE, EXPLAIN) are allowed
- ✅ Write keywords in strings/comments are ignored

---

## 3. Schema and Discovery User Stories

### S1: List Databases and Tables

**User Story:** As an agent, I can list databases and tables so that I can explore the schema.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| S1.1 | SHOW DATABASES | 1. Run `./clickhouse-skill query --query "SHOW DATABASES"` | List of databases in JSON format | ⬜ |
| S1.2 | SHOW TABLES | 1. Run `./clickhouse-skill query --query "SHOW TABLES FROM default"` | List of tables in JSON format | ⬜ |
| S1.3 | DESCRIBE table | 1. Run `./clickhouse-skill query --query "DESCRIBE default.events"` | Column schema in JSON format | ⬜ |
| S1.4 | Query patterns documented | 1. Check `skill/references/memory/show_databases.md` | Contains SHOW DATABASES query pattern | ⬜ |
| S1.5 | Query patterns documented | 1. Check `skill/references/memory/show_tables.md` | Contains SHOW TABLES pattern | ⬜ |
| S1.6 | Query patterns documented | 1. Check `skill/references/memory/describe_table.md` | Contains DESCRIBE pattern | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Documented queries: `SHOW DATABASES`, `SHOW TABLES FROM db`, `DESCRIBE db.table`
- ✅ Queries return structured JSON results
- ✅ Query patterns are documented in skill memory

---

### S2: Approximate Row Counts

**User Story:** As an agent, I can get approximate row counts without full scans so that I can reason about data volume.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| S2.1 | system.parts query | 1. Run query from `skill/references/memory/system_parts.md` | Returns approximate row counts | ⬜ |
| S2.2 | No full table scan | 1. Run system.parts query on large table | Query completes quickly (uses system tables) | ⬜ |
| S2.3 | Pattern documented | 1. Check `skill/references/memory/system_parts.md` | Contains system.parts query pattern | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Documented: `system.parts` pattern in skill memory
- ✅ Query provides approximate row counts without full scans
- ✅ Query is efficient for large tables

---

### S3: Record Schema and Semantics

**User Story:** As an agent, I can record schema and semantics I discover so that future sessions don't need to re-discover.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| S3.1 | Domain directory exists | 1. Check `skill/references/domain/` | Directory exists with index.md, schema.md, conventions.md, pitfalls.md | ⬜ |
| S3.2 | Self-reflection protocol documented | 1. Check `skill/SKILL.md` | Contains self-reflection protocol with checkpoint 1 (domain/schema discovery) | ⬜ |
| S3.3 | Agent can write to domain/ | 1. Manually test: create file in `skill/references/domain/` | File can be created (permissions allow) | ⬜ |
| S3.4 | Schema discovery checkpoint | 1. Review self-reflection protocol | Checkpoint 1 instructs to update `references/domain/` when new schema discovered | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Self-reflection protocol includes "schema/domain discovery" checkpoint
- ✅ Agents can write to `references/domain/` when they learn new structure
- ✅ Domain knowledge structure is in place

---

## 4. Skill Distribution and Knowledge Accumulation User Stories

### D1: Install Binary via Script

**User Story:** As an agent, I can install the binary via a script so that I don't need manual download.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| D1.1 | Install script exists | 1. Check `skill/scripts/install.sh` | File exists and is executable | ⬜ |
| D1.2 | OS detection | 1. Run install script on macOS | Detects darwin and appropriate arch | ⬜ |
| D1.3 | OS detection | 1. Run install script on Linux | Detects linux and appropriate arch | ⬜ |
| D1.4 | Architecture detection | 1. Run install script | Detects amd64 or arm64 correctly | ⬜ |
| D1.5 | Download from GitHub | 1. Run install script (with mock/test release) | Downloads correct artifact for platform | ⬜ |
| D1.6 | Binary placed correctly | 1. Run install script | Binary placed in skill directory | ⬜ |
| D1.7 | Binary is executable | 1. Run install script | Binary has execute permissions | ⬜ |
| D1.8 | Unsupported platform error | 1. Run on unsupported platform | Clear error message | ⬜ |

**Acceptance Criteria Verification:**
- ✅ `scripts/install.sh` detects OS/arch
- ✅ Downloads from GitHub Releases (latest `v*` tag)
- ✅ Binary is placed in skill directory and is executable

---

### D2: Read Existing Project Knowledge

**User Story:** As an agent, I read existing project knowledge before querying so that I don't ask for or reconstruct domain context.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| D2.1 | Domain knowledge mandate | 1. Check `skill/SKILL.md` | Contains mandate to read `references/domain/index.md` and `references/memory/index.md` before querying | ⬜ |
| D2.2 | Memory index exists | 1. Check `skill/references/memory/index.md` | File exists with query pattern index | ⬜ |
| D2.3 | Domain index exists | 1. Check `skill/references/domain/index.md` | File exists with domain knowledge index | ⬜ |
| D2.4 | Instructions are clear | 1. Review SKILL.md mandate | Instructions are explicit: "MUST read before writing any query" | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Skill mandates: read `references/memory/index.md` AND `references/domain/` before writing any query
- ✅ Index files exist and are accessible
- ✅ Instructions are clear and explicit

---

### D3: Record New Knowledge

**User Story:** As an agent, I record new schema, semantics, queries, and pitfalls after each run so that knowledge accumulates.

**Test Cases:**

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| D3.1 | Self-reflection protocol | 1. Check `skill/SKILL.md` | Contains 4 checkpoints: domain discovery, new queries, errors, done | ⬜ |
| D3.2 | Checkpoint 1 documented | 1. Review self-reflection protocol | Checkpoint 1: domain/schema discovery | ⬜ |
| D3.3 | Checkpoint 2 documented | 1. Review self-reflection protocol | Checkpoint 2: new query patterns | ⬜ |
| D3.4 | Checkpoint 3 documented | 1. Review self-reflection protocol | Checkpoint 3: errors | ⬜ |
| D3.5 | Checkpoint 4 documented | 1. Review self-reflection protocol | Checkpoint 4: done | ⬜ |
| D3.6 | Protocol is mandatory | 1. Review SKILL.md | Protocol is marked as "MANDATORY" | ⬜ |

**Acceptance Criteria Verification:**
- ✅ Self-reflection protocol: Checkpoint 1 (domain/schema discovery)
- ✅ Checkpoint 2 (new query patterns)
- ✅ Checkpoint 3 (errors)
- ✅ Checkpoint 4 (done)
- ✅ Protocol is clearly marked as mandatory

---

## 5. Additional Functional Requirements Testing

### 5.1 Query Timeout

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| T1 | Default timeout | 1. Run query without --timeout | Query uses 60 second timeout | ⬜ |
| T2 | Custom timeout | 1. Run `./clickhouse-skill query --query "SELECT 1" --timeout 120` | Query uses 120 second timeout | ⬜ |
| T3 | Invalid timeout | 1. Run `./clickhouse-skill query --query "SELECT 1" --timeout -1` | Error: "timeout must be a positive integer" | ⬜ |
| T4 | Timeout exceeded | 1. Run long-running query that exceeds timeout | Query is aborted by ClickHouse server | ⬜ |

---

### 5.2 Credential Fallback

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| F1 | Env var fallback | 1. Set CLICKHOUSE_URL, CLICKHOUSE_USER, CLICKHOUSE_PASSWORD<br>2. Remove keyring entry<br>3. Run query | Query uses env vars | ⬜ |
| F2 | Keyring precedence | 1. Set both keyring and env vars<br>2. Run query | Query uses keyring (not env vars) | ⬜ |
| F3 | No credentials error | 1. Remove keyring and env vars<br>2. Run query | Error: "No credentials found. Run 'clickhouse-skill auth'..." | ⬜ |

---

### 5.3 FORMAT Clause Handling

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| F4 | Preserve existing FORMAT | 1. Run `./clickhouse-skill query --query "SELECT 1 FORMAT CSV" --format json` | Output is CSV (query FORMAT preserved) | ⬜ |
| F5 | Append FORMAT if missing | 1. Run `./clickhouse-skill query --query "SELECT 1" --format json` | Query becomes "SELECT 1\nFORMAT JSONEachRow" | ⬜ |
| F6 | FORMAT in subquery | 1. Run query with FORMAT in subquery but not top-level | FORMAT is appended at top level | ⬜ |

---

### 5.4 HTTP Request Format

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| H1 | POST method | 1. Monitor network traffic<br>2. Run query | Request uses POST method | ⬜ |
| H2 | Form-urlencoded body | 1. Monitor network traffic<br>2. Run query | Body is form-urlencoded with `query=...` | ⬜ |
| H3 | Basic auth header | 1. Monitor network traffic<br>2. Run query | Authorization header contains Basic auth | ⬜ |
| H4 | TLS verification | 1. Use HTTPS URL with invalid cert | Connection fails (no skip-verify option) | ⬜ |
| H5 | URL trailing slash | 1. Use URL without trailing slash<br>2. Run query | URL has trailing slash appended | ⬜ |

---

### 5.5 SQL Validation Edge Cases

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| V1 | Empty query | 1. Run `./clickhouse-skill query --query ""` | Error: "Query cannot be empty" | ⬜ |
| V2 | Whitespace-only query | 1. Run `./clickhouse-skill query --query "   "` | Error: "Query cannot be empty" | ⬜ |
| V3 | Comment-only query | 1. Run `./clickhouse-skill query --query "-- comment"` | Query passes validation (may fail at ClickHouse) | ⬜ |
| V4 | Nested quotes | 1. Run `./clickhouse-skill query --query "SELECT 'INSERT INTO test' as x"` | Query passes (INSERT in string literal) | ⬜ |
| V5 | Multi-line comment | 1. Run query with `/* INSERT */ SELECT 1` | Query passes (INSERT in comment) | ⬜ |

---

## 6. Cross-Platform Testing

### 6.1 Build and Binary

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| B1 | Build on macOS | 1. Run `bun run build` on macOS | Binary created successfully | ⬜ |
| B2 | Build on Linux | 1. Run `bun run build` on Linux | Binary created successfully | ⬜ |
| B3 | Binary size | 1. Check binary size | Binary < 80 MB | ⬜ |
| B4 | Binary execution | 1. Run binary | Binary executes without runtime errors | ⬜ |
| B5 | Cold start time | 1. Measure time to first output | < 500 ms | ⬜ |

---

### 6.2 Platform-Specific Features

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| P1 | macOS keychain | 1. Run auth on macOS | Credentials stored in macOS Keychain | ⬜ |
| P2 | Linux keyring | 1. Run auth on Linux (with libsecret) | Credentials stored in keyring | ⬜ |
| P3 | Linux env fallback | 1. Run on Linux without libsecret | Falls back to env vars | ⬜ |
| P4 | Windows credential manager | 1. Run auth on Windows | Credentials stored in Credential Manager | ⬜ |

---

## 7. Integration Testing

### 7.1 End-to-End Workflow

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| E1 | Complete workflow | 1. Install binary<br>2. Run auth<br>3. Run query<br>4. Check output | All steps complete successfully | ⬜ |
| E2 | Multiple queries | 1. Run 10 different queries sequentially | All queries execute successfully | ⬜ |
| E3 | Error recovery | 1. Run invalid query<br>2. Fix and run again | Second query succeeds | ⬜ |

---

## 8. Performance Testing

### 8.1 Query Performance

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| P5 | Small result set | 1. Query returning 10 rows | Completes quickly | ⬜ |
| P6 | Medium result set | 1. Query returning 1000 rows | Completes in reasonable time | ⬜ |
| P7 | Large result set | 1. Query returning 100k rows | Completes (may be slow but doesn't crash) | ⬜ |

---

## 9. Security Testing

### 9.1 Credential Security

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| S1 | Password not in logs | 1. Run auth with password<br>2. Check logs/process list | Password not visible in logs | ⬜ |
| S2 | Credentials encrypted | 1. Inspect keyring storage | Credentials are encrypted at rest | ⬜ |
| S3 | TLS required | 1. Use HTTPS URL | TLS connection established | ⬜ |
| S4 | No skip-verify | 1. Try to use invalid cert | Connection fails (no bypass) | ⬜ |

---

## 10. Documentation Testing

### 10.1 Skill Documentation

| ID | Test Case | Steps | Expected Result | Status |
|----|-----------|-------|-----------------|--------|
| D1 | SKILL.md completeness | 1. Review SKILL.md | Contains all required sections per PRD §6.1 | ⬜ |
| D2 | Query memory docs | 1. Review memory/ files | All 5 initial patterns documented | ⬜ |
| D3 | Domain structure | 1. Review domain/ files | All required files exist | ⬜ |
| D4 | README accuracy | 1. Follow README instructions | Instructions work as documented | ⬜ |

---

## Test Execution Summary

### Test Status Legend
- ⬜ Not Started
- 🟡 In Progress
- ✅ Passed
- ❌ Failed
- ⚠️ Blocked

### Test Coverage

- **Total Test Cases:** ~120+
- **User Stories Covered:** All 13 user stories (A1-A3, Q1-Q5, S1-S3, D1-D3)
- **Functional Requirements:** All major requirements
- **Edge Cases:** SQL validation, error handling, platform differences

### Test Execution Order

1. **Unit/Component Tests:** Authentication, validation, query execution
2. **Integration Tests:** End-to-end workflows
3. **Platform Tests:** Cross-platform builds and execution
4. **Security Tests:** Credential handling, TLS
5. **Documentation Tests:** Skill content, README

---

## Sign-Off

**QA Engineer:** _________________ **Date:** _________

**Development Lead:** _________________ **Date:** _________

**Product Owner:** _________________ **Date:** _________
