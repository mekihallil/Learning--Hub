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





## 🧱 142. Heaps, Blocks, and Tuples

**What it does:** Defines the three words Postgres uses for storage. The **heap** is a table's file. A **block** (or **page**) is a fixed 8 KB chunk of that file. A **tuple** (or **item**) is one **row**.
**Why it is used:** Postgres never reads "a row" from disk. It reads a **whole block** and picks the row out of it. That one fact explains most performance behavior.
**When to use it:** Any time you wonder how much work a query really does.

**Analogy:** A **book**. The whole book is the heap, each page is a block, and each line of text is a tuple. To read one line, you still have to **turn to the page**.

### The three words
| Word | Also called | Meaning | Example |
|---|---|---|---|
| **Heap** | Relation file | All the rows of one table, unsorted | The `users` file |
| **Block** | Page | A fixed-size chunk of the heap | 8192 bytes |
| **Tuple** | Item, row | One row, stored inside a block | One user |

### How big is a block?
```sql
SHOW block_size;
```
**Output:**
```
 block_size
------------
 8192
(1 row)
```
That's 8 KB, the default for almost every installation.

### Every row has an address: `ctid`
`ctid` is a hidden column on every table. It means **(block number, item number)**:
```sql
SELECT ctid, id, username FROM users ORDER BY id;
```
**Output:**
```
  ctid  | id | username
--------+----+-----------
 (0,1)  |  1 | monahan93
 (0,2)  |  2 | pferrer
 (0,3)  |  3 | si93onis
 (0,4)  |  4 | 99stroman
 (0,5)  |  5 | alyson14
 (0,6)  |  6 | gwen20
 (0,7)  |  7 | rosalia64
 (0,8)  |  8 | joany77
 (0,9)  |  9 | kyle_h
 (0,10) | 10 | mara_t
(10 rows)
```
All ten users sit in **block 0**, items 1 to 10. Blocks are numbered from 0.

### How many blocks does a table have?
```sql
SELECT pg_relation_size('users') / current_setting('block_size')::int AS blocks;
```
**Output:**
```
 blocks
--------
      1
(1 row)
```

### A bigger table spreads over many blocks
This uses the `scratch_numbers` table from topic 140 (re-create it there if you dropped it):
```sql
SELECT pg_relation_size('scratch_numbers') / 8192 AS blocks;
```
**Output:**
```
 blocks
--------
    443
(1 row)
```
**How many rows are in each block?**
```sql
SELECT (ctid::text::point)[0]::int AS block, COUNT(*) AS rows
FROM scratch_numbers
GROUP BY block
ORDER BY block
LIMIT 3;
```
**Output:**
```
 block | rows
-------+------
     0 |  226
     1 |  226
     2 |  226
(3 rows)
```
**The last block is only partly full:**
```sql
SELECT (ctid::text::point)[0]::int AS block, COUNT(*) AS rows
FROM scratch_numbers
GROUP BY block
ORDER BY block DESC
LIMIT 1;
```
**Output:**
```
 block | rows
-------+------
   442 |  108
(1 row)
```
`442 x 226 + 108 = 100,000`, so every row is accounted for. (`ctid::text::point` is a handy trick for pulling the block number out of `ctid`.)

### Why this matters for speed
| Question | Answer |
|---|---|
| To read **one** row, what does Postgres load? | The **whole 8 KB block** that contains it |
| To find id 5 with no index? | It must check **every block** (all 443) |
| Why are narrow rows faster to scan? | More rows fit in each block, so fewer blocks are read |

> ⚠️ **Warning:** **`ctid` is not a stable id.** It changes when a row is updated (topic 143) or the table is rewritten. Never store it or use it as a key. Use your `id` column.

> ⚠️ **Warning:** Rows come back in **no guaranteed order**. The `ctid` order looks tidy only because we inserted in order. Always add `ORDER BY` (topic 59).

> 🏆 **Golden Rule:** **Postgres reads blocks, not rows.** Performance is mostly about how many blocks a query has to touch.




## 🗺️ 143. Block Data Layout

**What it does:** Opens up **one 8 KB block** to show how rows are arranged inside it: a header, a list of pointers, free space, and the rows themselves, packed from the end.
**Why it is used:** The layout explains why updates leave old copies behind, why a block holds about 226 tiny rows, and why `VACUUM` exists.
**When to use it:** When you want to understand disk space, `ctid`, and how updates really work.

**Analogy:** A **page with a table of contents at the top and the entries written from the bottom up**. The contents list grows downward, the entries grow upward, and the blank space between them shrinks until the page is full.

### The layout of one block
```
┌────────────────────────────────────────────┐ 0
│ Page header (24 bytes)                     │
├────────────────────────────────────────────┤ 24
│ Item pointers (4 bytes each) ───►          │
│ [1][2][3][4] ...                           │
├────────────────────────────────────────────┤  ◄── lower
│                                            │
│            FREE SPACE                      │
│                                            │
├────────────────────────────────────────────┤  ◄── upper
│ ... [tuple 4][tuple 3][tuple 2][tuple 1]   │
│            ◄── tuples grow upward          │
├────────────────────────────────────────────┤  ◄── special (empty in a heap)
└────────────────────────────────────────────┘ 8192
```
| Part | Size | Job |
|---|---|---|
| **Page header** | 24 bytes | Bookkeeping, including the `lower`, `upper`, and `special` markers |
| **Item pointers** | 4 bytes each | A small directory. Pointer 3 says where tuple 3 starts and how long it is |
| **Free space** | Whatever is left | The gap between the pointers and the tuples |
| **Tuples** | Variable | The row data, packed from the **end** of the block |
| **Special space** | 0 in a table | Used by index blocks, not heap blocks |

### Why pointers? The `ctid` link
`ctid = (0, 3)` means "block 0, **item pointer 3**." The pointer then leads to the tuple. This extra step lets Postgres **move a tuple around inside the block** without changing its address.

### What a tuple contains
| Part | Size | Holds |
|---|---|---|
| **Tuple header** | 23 bytes, padded to 24 | Which transactions created or deleted it, its `ctid`, and flags |
| **Null bitmap** | 1 bit per column, only if the row has a `NULL` | Which columns are `NULL` |
| **Padding** | 0 to 7 bytes | Aligns the data to 8-byte boundaries |
| **Column data** | Depends on the types | Your actual values |

### The arithmetic, for a table of one integer
```
tuple  =  24 (header)  +  4 (integer)  =  28  →  rounded up to 32 bytes
cost   =  32 (tuple)   +  4 (pointer)  =  36 bytes per row
usable =  8192 - 24 (header)           =  8168 bytes per block
rows   =  8168 / 36                    =  226 rows   (226.9, rounded down)
```
That's exactly the **226** rows per block we counted in topic 142.

### Optional: look inside a real block
The `pageinspect` extension is for learning only, and it needs superuser rights (as `postgres` you have them):
```sql
CREATE EXTENSION IF NOT EXISTS pageinspect;

SELECT lower, upper, special, pagesize
FROM page_header(get_raw_page('users', 0));
```
**Output (`lower` and `upper` follow the layout above):**
```
 lower | upper | special | pagesize
-------+-------+---------+----------
    64 |  ...  |    8192 |     8192
(1 row)
```
`lower` is `24 + 4 x 10 = 64` for ten rows on a freshly seeded table. `upper` depends on the size of your rows. `special` equals `pagesize` because a heap block has no special space.

### Why updates leave old copies behind
Postgres never changes a row in place. An `UPDATE` **writes a new tuple** and leaves the old one, which is called **MVCC** (multi-version concurrency control). Other transactions can still see the old version until they're done.
```sql
BEGIN;

UPDATE users SET bio = 'hello' WHERE id = 1;
SELECT ctid, id, username FROM users WHERE id = 1;

ROLLBACK;

SELECT ctid, id, username FROM users WHERE id = 1;
```
**Output:**
```
BEGIN
UPDATE 1
 ctid  | id | username
-------+----+-----------
 (0,11) |  1 | monahan93
(1 row)

ROLLBACK
 ctid  | id | username
-------+----+-----------
 (0,1) |  1 | monahan93
(1 row)
```
The update made a **new tuple at item 11**. After `ROLLBACK`, the new copy is thrown away and the original at item 1 is visible again. The dead copy still takes up space until `VACUUM` cleans it up (topic 144).

### What this means in practice
| Fact | Consequence |
|---|---|
| A row must fit in a block | Rows can't exceed about 8 KB, so larger values are moved out of line (TOAST) |
| Updates create new tuples | Tables with many updates collect dead copies ("bloat") |
| Pointers decouple address from position | Rows can be tidied up inside a block |
| Fewer, narrower columns | More rows per block, so faster scans |

> ⚠️ **Warning:** Don't run `pageinspect` on a production database. It exposes raw page contents and needs superuser access.

> ⚠️ **Warning:** After the rolled-back update above, `lower` reads `68` instead of `64` until a `VACUUM`, because the dead tuple still has its pointer.

> ⚠️ **Warning:** Exact byte counts differ for rows that contain `NULL`s (the null bitmap adds bytes) and for columns of other types.

> 🏆 **Golden Rule:** **A block is a header, a directory of pointers, free space, and rows packed from the back.** Updates add new rows instead of editing old ones, which is why cleanup matters.