# clickhouse-skill

An agent skill that enables AI agents to **read** data from ClickHouse databases and—critically—**learn and remember domain knowledge about the database being queried**. It provides a simple, self-contained interface for running single-statement, read-focused SQL queries, plus a project-specific knowledge base that accumulates schema, semantics, and conventions so the agent doesn't need domain context re-explained every session.

## Features

- **Project-specific knowledge base**: Accumulates schema, semantics, conventions, queries, and pitfalls per project
- **Binary distribution**: Single executable per platform, no runtime required
- **OS credential storage**: Uses OS keychain (macOS Keychain, Windows Credential Manager, Linux keyutils/Secret Service)
- **Per-directory auth**: Different projects can use different ClickHouse endpoints and credentials
- **Read-focused safety**: Blocks obvious write operations client-side (hard enforcement requires read-only credentials)
- **Agent-first design**: Output formats, error handling, and documentation tailored for AI consumption

## Installation

### For Agents

If the `clickhouse-skill` binary is missing, install it:

```bash
./skill/scripts/install.sh
```

This downloads the latest release for your platform from GitHub Releases.

### For Development

```bash
bun install
bun run build
```

This creates a `clickhouse-skill` binary in the project root.

## Setup

**⚠️ IMPORTANT: The `auth` command is for humans only. AI agents must NEVER run it.**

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

## Safety

- The CLI accepts **single-statement queries only** (rejects multiple statements)
- **Write operations are blocked client-side** (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, etc.)
- **Hard read-only enforcement** requires read-only ClickHouse credentials/settings on the server

## Skill Documentation

For detailed usage instructions, self-reflection protocol, and domain knowledge management, see [skill/SKILL.md](skill/SKILL.md).

## Project Structure

```
clickhouse-skill/
├── src/                    # TypeScript source code
│   ├── index.ts           # CLI entry point
│   ├── auth.ts            # Authentication flow
│   ├── query.ts           # Query execution
│   ├── validate.ts        # SQL validation
│   └── keyring.ts         # Credential storage
├── skill/                 # Agent skill package
│   ├── SKILL.md           # Skill instructions
│   ├── scripts/
│   │   └── install.sh     # Binary installer
│   └── references/
│       ├── memory/        # Reusable query patterns
│       └── domain/        # Project-specific knowledge
├── docs/
│   └── PRD.md            # Product Requirements Document
└── README.md
```

## Development

### Build

```bash
bun run build
```

### Run Locally

```bash
bun run dev -- query --query "SELECT 1"
```

### Cross-Compilation

The project uses Bun's built-in cross-compilation. Build for different targets:

```bash
bun build ./src/index.ts --compile --outfile clickhouse-skill-linux-amd64 --target linux-x64
bun build ./src/index.ts --compile --outfile clickhouse-skill-darwin-arm64 --target darwin-arm64
bun build ./src/index.ts --compile --outfile clickhouse-skill-darwin-amd64 --target darwin-x64
bun build ./src/index.ts --compile --outfile clickhouse-skill-windows-amd64.exe --target windows-x64
```

## Release

Releases are created automatically via GitHub Actions when a `v*` tag is pushed:

```bash
git tag v0.1.0
git push origin v0.1.0
```

## License

MIT

## See Also

- [Product Requirements Document](docs/PRD.md)
- [Skill Documentation](skill/SKILL.md)
