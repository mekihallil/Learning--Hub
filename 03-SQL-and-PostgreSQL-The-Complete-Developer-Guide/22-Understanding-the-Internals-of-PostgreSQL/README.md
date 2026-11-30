## ⏱️ 140. Thinking About Performance

**What it does:** Introduces the section on **how fast queries run** and why. Most of the time, a query is slow because Postgres has to **read too much data from disk**.
**Why it is used:** Ten rows never feel slow. A real app has millions, and that's where design choices (indexes, query shape) start to matter.
**When to use it:** Before you "optimize" anything. Measure first, then change.

**Analogy:** A car's **dashboard**. You don't guess why the trip is slow, you read the gauges: speed, fuel, temperature.

### Where the time goes
| Cost | Meaning |
|---|---|
| Reading data | Pulling blocks of the table from disk or memory |
| Doing work on it | Filtering, sorting, joining, counting |
| Sending the result | Returning many rows costs more than returning a few |

The first one dominates. The next topics show **what a table looks like on disk**, which explains why.

### Make a table big enough to measure
```sql
DROP TABLE IF EXISTS scratch_numbers;

CREATE TABLE scratch_numbers AS
SELECT g AS id FROM generate_series(1, 100000) AS g;

ANALYZE scratch_numbers;
```
**Output:**
```
DROP TABLE
SELECT 100000
ANALYZE
```
`ANALYZE` refreshes the statistics the planner uses to estimate costs.

### Gauge 1: `\timing`
```sql
\timing on
SELECT COUNT(*) FROM scratch_numbers WHERE id = 5;
```
**Output (your time will differ):**
```
Timing is on.
 count
-------
     1
(1 row)

Time: 8.412 ms
```
Run it three times. The first run is often slower, because the data isn't in memory yet.

### Gauge 2: `EXPLAIN` shows the plan without running it
```sql
EXPLAIN SELECT * FROM scratch_numbers;
```
**Output:**
```
                           QUERY PLAN
----------------------------------------------------------------
 Seq Scan on scratch_numbers  (cost=0.00..1443.00 rows=100000 width=4)
(1 row)
```
```sql
EXPLAIN SELECT * FROM scratch_numbers WHERE id = 5;
```
**Output:**
```
                          QUERY PLAN
--------------------------------------------------------------
 Seq Scan on scratch_numbers  (cost=0.00..1693.00 rows=1 width=4)
   Filter: (id = 5)
(1 row)
```
| Piece | Meaning |
|---|---|
| `Seq Scan` | **Sequential scan:** read the **whole table**, row by row |
| `cost=0.00..1693.00` | The planner's estimate in arbitrary units (start-up cost, then total) |
| `rows=1` | Estimated rows returned |
| `width=4` | Estimated bytes per row |
| `Filter: (id = 5)` | The `WHERE` test applied to every row |

### Gauge 3: `EXPLAIN ANALYZE` runs it and reports what happened
```sql
EXPLAIN ANALYZE SELECT * FROM scratch_numbers WHERE id = 5;
```
**Output (the "actual" numbers will differ):**
```
 Seq Scan on scratch_numbers  (cost=0.00..1693.00 rows=1 width=4) (actual time=0.0xx..xx.xxx rows=1 loops=1)
   Filter: (id = 5)
   Rows Removed by Filter: 99999
 Planning Time: 0.0xx ms
 Execution Time: xx.xxx ms
```
`Rows Removed by Filter: 99999` is the clue. To find **one** row, Postgres looked at **every** row. Topics 141 to 144 explain why.

### In pgAdmin
The Query Tool has an **Explain** button (and **Explain Analyze**) that draws the plan as a diagram (topic 86).

### The performance habits
| Habit | Why |
|---|---|
| Test with **realistic amounts** of data | A plan that's fine for 10 rows can be terrible for 10 million |
| **Measure** before and after a change | Guessing is usually wrong |
| Return **only the columns and rows you need** | Less to read, less to send |
| Add indexes **for a measured problem** | Indexes help reads but slow writes (a later topic) |

> ⚠️ **Warning:** **`EXPLAIN ANALYZE` actually runs the query.** For an `UPDATE` or `DELETE`, wrap it in `BEGIN` ... `ROLLBACK` so it changes nothing (topic 18).

> ⚠️ **Warning:** Cost numbers are **estimates**, not milliseconds. Compare them to each other, and trust `Execution Time` for real speed.

> 🏆 **Golden Rule:** **Measure, don't guess.** Read the plan, find the step that does the most work, and fix that one.




## 📂 141. Where Does Postgres Store Data

**What it does:** Shows where your data physically lives: **files in a data directory**, with one file (or more) per table.
**Why it is used:** "The database" feels abstract. Knowing it's ordinary files makes later ideas (blocks, indexes, `VACUUM`) concrete.
**When to use it:** When you want to understand disk usage, backups, or why a query reads so much.

**Analogy:** A **filing cabinet**. The cabinet is the data directory, each drawer is a database, and each folder in a drawer is a table.

### Find the data directory
```sql
SHOW data_directory;
```
**Output (yours depends on your system):**
```
      data_directory
---------------------------
 /var/lib/postgresql/18/main
(1 row)
```
Typical locations:

| System | Usual data directory |
|---|---|
| Windows (EDB installer) | `C:\Program Files\PostgreSQL\18\data` |
| macOS (EDB installer) | `/Library/PostgreSQL/18/data` |
| macOS (Homebrew, Apple Silicon) | `/opt/homebrew/var/postgresql@18` |
| Debian / Ubuntu | `/var/lib/postgresql/18/main` |
| Fedora / RHEL | `/var/lib/pgsql/18/data` |

### What's inside
| Item | Holds |
|---|---|
| `base/` | **Your databases**, one folder per database |
| `global/` | Data shared by the whole server (roles, the list of databases) |
| `pg_wal/` | The write-ahead log (a safety journal of changes) |
| `PG_VERSION` | The major version number |
| `postgresql.conf`, `pg_hba.conf` | Settings and login rules (on some systems they live in `/etc`) |

### Which folder is my database?
```sql
SELECT oid, datname FROM pg_database WHERE datname = 'social_app';
```
**Output (the number differs on your machine):**
```
  oid  |  datname
-------+------------
 16421 | social_app
(1 row)
```
Its files are under `base/16421/`.

### Which file is my table?
```sql
SELECT pg_relation_filepath('users');
```
**Output (numbers differ):**
```
 pg_relation_filepath
----------------------
 base/16421/16436
(1 row)
```
So the `users` table is the file `base/16421/16436`, named by a number, not by the table name. An index is a file too:
```sql
SELECT pg_relation_filepath('users_pkey');
```
**Output:**
```
 pg_relation_filepath
----------------------
 base/16421/16442
(1 row)
```

### How big is it?
```sql
SELECT pg_relation_size('users') AS bytes,
       pg_size_pretty(pg_relation_size('users')) AS pretty;
```
**Output:**
```
 bytes |    pretty
-------+--------------
  8192 | 8192 bytes
(1 row)
```
**Exactly 8192.** That's **one block**, which is the next topic. In `psql`, `\dt+` shows the size of every table.

### More files per table
| File | Holds |
|---|---|
| `16436` | The table's rows (the **heap**) |
| `16436_fsm` | The **free space map** (which blocks have room) |
| `16436_vm` | The **visibility map** (which blocks are all up to date) |
| `16436.1`, `.2`, ... | The table continues in a new file every **1 GB** |

Very large values are also moved into a hidden companion table (called **TOAST**) instead of sitting in the main file.

### The file name can change
```sql
SELECT relname, relfilenode FROM pg_class WHERE relname = 'users';
```
**Output:**
```
 relname | relfilenode
---------+-------------
 users   |       16436
(1 row)
```
Commands that rewrite a table, such as `TRUNCATE` and `VACUUM FULL`, give it a **new** file number.

> ⚠️ **Warning:** **Never edit, move, or delete files in the data directory** while Postgres is running. You can corrupt the whole database.

> ⚠️ **Warning:** Copying the data directory is **not** a safe backup. Use `pg_dump` (topic 136).

> ⚠️ **Warning:** The data directory is owned by the `postgres` operating-system user, so you usually can't open it as a normal user. That's by design.

> 🏆 **Golden Rule:** **A table is a file, and `pg_relation_filepath()` tells you which one.** Everything about speed comes from how Postgres reads that file.