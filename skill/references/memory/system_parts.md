# System Parts (Row Counts)

Get approximate row counts without full table scans using `system.parts`.

## SQL

```sql
SELECT
    database,
    table,
    sum(rows) as approximate_rows
FROM system.parts
WHERE active = 1
GROUP BY database, table
ORDER BY approximate_rows DESC
```

## Bash Command

```bash
./clickhouse-skill query --query "SELECT database, table, sum(rows) as approximate_rows FROM system.parts WHERE active = 1 GROUP BY database, table ORDER BY approximate_rows DESC"
```
