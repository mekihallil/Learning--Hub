## 🔍 145. Full Table Scans

**What it does:** Explains what happens when Postgres has **no shortcut** for finding rows: it reads **every block** of the table and tests each row against your `WHERE`. This is a **sequential scan** (a "full table scan").
**Why it is used:** It's the default. It's also the baseline that indexes (topics 146 and 147) are measured against.
**When to use it:** Understand it whenever a query is slower than you expected. The first question is always "did it scan the whole table?"

**Analogy:** Finding one name in a **phone book with no alphabetical order**. You start at page 1 and read to the end, even after you've found the name, because you can't know whether there's another one.

### Build a practice table
```sql
DROP TABLE IF EXISTS scan_demo;

CREATE TABLE scan_demo AS
SELECT g AS id, g % 100 AS bucket
FROM generate_series(1, 100000) AS g;

ANALYZE scan_demo;
```
**Output:**
```
DROP TABLE
SELECT 100000
ANALYZE
```
`bucket` repeats the values 0 to 99, so each value appears 1,000 times.
```sql
SELECT pg_relation_size('scan_demo') / 8192 AS blocks;
```
**Output:**
```
 blocks
--------
    443
(1 row)
```
Two integers per row give 226 rows per block, so 100,000 rows need 443 blocks (topic 143).

### Finding one row with no index
```sql
EXPLAIN SELECT * FROM scan_demo WHERE id = 5;
```
**Output:**
```
                        QUERY PLAN
----------------------------------------------------------
 Seq Scan on scan_demo  (cost=0.00..1693.00 rows=1 width=8)
   Filter: (id = 5)
(1 row)
```
**Where the cost comes from:**
```
443 blocks    x 1.00   (reading a block)         =  443
100000 rows   x 0.01   (handling a row)          = 1000
100000 rows   x 0.0025 (testing the WHERE)       =  250
                                           total = 1693
```
The cost grows **with the size of the table**. Double the rows and you double the cost.

### Run it and count the waste
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM scan_demo WHERE id = 5;
```
**Output (times will differ):**
```
 Seq Scan on scan_demo  (cost=0.00..1693.00 rows=1 width=8) (actual time=0.0xx..4.xxx rows=1 loops=1)
   Filter: (id = 5)
   Rows Removed by Filter: 99999
   Buffers: shared hit=443
 Execution Time: 4.xxx ms
```
| Line | Meaning |
|---|---|
| `rows=1` | One row matched |
| `Rows Removed by Filter: 99999` | Postgres examined and threw away the rest |
| `Buffers: shared hit=443` | It touched **all 443 blocks** (`hit` means already in memory, `read` means fetched from disk) |

### A missing value costs the same
```sql
EXPLAIN (ANALYZE) SELECT * FROM scan_demo WHERE id = -1;
```
**Output (times will differ):**
```
 Seq Scan on scan_demo  (cost=0.00..1693.00 rows=1 width=8) (actual time=...rows=0 loops=1)
   Filter: (id = (-1))
   Rows Removed by Filter: 100000
```
It can't know there's no match until it has read everything.

### Picking fewer columns doesn't help
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT id FROM scan_demo WHERE id = 5;
```
**Output (the `Buffers` line is the point):**
```
 Seq Scan on scan_demo  (...)
   Filter: (id = 5)
   Rows Removed by Filter: 99999
   Buffers: shared hit=443
```
Postgres reads **whole blocks**, and each block holds whole rows (topic 142). Asking for one column doesn't reduce the reading.

### `LIMIT` can stop early
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM scan_demo LIMIT 5;
```
**Output (times will differ):**
```
 Limit  (cost=0.00..0.07 rows=5 width=8) (actual time=... rows=5 loops=1)
   Buffers: shared hit=1
   ->  Seq Scan on scan_demo  (cost=0.00..1443.00 rows=100000 width=8) (...)
```
It read **one block** and stopped, because any 5 rows will do. Add a `WHERE` that matches rarely, and the early exit disappears.

### A full scan can be the right choice
| Situation | Is a scan fine? |
|---|---|
| A **tiny** table (a few blocks) | ✅ Yes, it's as cheap as anything |
| You need **most** of the rows | ✅ Yes, reading them in order is the cheapest way |
| A one-off report on a table you rarely query | ✅ Usually |
| One row out of millions, again and again | ❌ This is where an index helps |

Postgres chooses the plan itself. On a 10-row table like `users`, it will scan the table even though a primary key index exists, because one block is the cheapest read.

### What makes a scan slow
| Cause | Effect |
|---|---|
| More rows | More blocks |
| Wider rows | Fewer rows per block, so more blocks |
| Lots of dead rows (topic 144) | Blocks full of rows nobody can see |
| Cold cache | Blocks come from disk, not memory |
| Many users scanning at once | Competing for the same I/O |

> ⚠️ **Warning:** A scan that's fast on 10,000 rows can be painfully slow on 10 million. **Test with realistic amounts of data.**

> ⚠️ **Warning:** `Rows Removed by Filter` is the number to watch. If it's huge compared with the rows returned, you're reading far more than you keep.

> ⚠️ **Warning:** `EXPLAIN ANALYZE` actually **runs** the statement. For an `UPDATE` or `DELETE`, wrap it in `BEGIN` ... `ROLLBACK` (topic 140).

> 🏆 **Golden Rule:** **A full scan costs the size of the table, no matter how few rows you want.** If you want a few rows out of many and you ask for them often, you need a better way in (topic 146).





## 📇 146. What's an Index

**What it does:** An **index** is a separate, **sorted** structure that maps column values to the **address** of the matching rows. Postgres searches the small, sorted index, then jumps straight to the right block.
**Why it is used:** It turns "read the whole table" into "look it up." A search that touched 443 blocks touches only a handful.
**When to use it:** On columns you **filter, join, or sort by** often, in tables that are big enough to matter.

**Analogy:** The **index at the back of a book**. Instead of reading every page for "photosynthesis," you look it up alphabetically and go straight to page 214.

### What an index looks like
```
Index on scan_demo(id)            Table (heap)
 value  →  address (ctid)          block 0:  rows 1..226
    1   →  (0,1)                   block 1:  rows 227..452
    2   →  (0,2)                   ...
    3   →  (0,3)                   block 442: rows 99893..100000
  ...
  227   →  (1,1)
```
The index is **sorted by value** and each entry holds a `ctid`, the block and item address from topic 142.

### Create one
```sql
CREATE INDEX scan_demo_id_idx ON scan_demo (id);
```
**Output:**
```
CREATE INDEX
```
| Part | Meaning |
|---|---|
| `scan_demo_id_idx` | A name you choose (`table_column_idx` is a good convention) |
| `ON scan_demo (id)` | The table and the column to sort and search by |

### See the difference
```sql
EXPLAIN SELECT * FROM scan_demo WHERE id = 5;
```
**Output (the cost numbers are typical):**
```
                                 QUERY PLAN
----------------------------------------------------------------------------
 Index Scan using scan_demo_id_idx on scan_demo  (cost=0.29..8.31 rows=1 width=8)
   Index Cond: (id = 5)
(1 row)
```
The cost dropped from **1693** to about **8**. `Index Cond` replaces `Filter`, because the index finds the row **directly** instead of testing every row.
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM scan_demo WHERE id = 5;
```
**Output (times and exact buffer counts will differ):**
```
 Index Scan using scan_demo_id_idx on scan_demo  (cost=0.29..8.31 rows=1 width=8) (actual time=0.0xx..0.0xx rows=1 loops=1)
   Index Cond: (id = 5)
   Buffers: shared hit=3
 Execution Time: 0.0xx ms
```
About **3 blocks** instead of 443: a couple of index blocks, plus the one table block that holds the row. (Topic 147 explains why.)

### Indexes you already have
You've been creating indexes without noticing. A `PRIMARY KEY` or `UNIQUE` constraint builds one automatically (topics 24 and 100):
```sql
SELECT indexname FROM pg_indexes WHERE tablename = 'users' ORDER BY indexname;
```
**Output:**
```
     indexname
--------------------
 users_pkey
 users_username_key
(2 rows)
```
That's why looking up a user by `id` or `username` is fast, and why `UNIQUE` can reject duplicates quickly. Foreign key columns do **not** get an index automatically, which is why we added `posts_user_id_idx` ourselves (topic 130).

### How big is an index?
```sql
SELECT pg_size_pretty(pg_relation_size('scan_demo_id_idx')) AS index_size,
       pg_size_pretty(pg_relation_size('scan_demo')) AS table_size;
```
**Output (the index size may differ slightly):**
```
 index_size | table_size
------------+------------
 2208 kB    | 3544 kB
(1 row)
```
The index is about **60% of the table**. It's a real, separate structure that takes real disk space.

### When an index can't help
**1. The column is wrapped in an expression** (topic 17):
```sql
EXPLAIN SELECT * FROM scan_demo WHERE id + 0 = 5;
```
**Output:**
```
 Seq Scan on scan_demo  (cost=... rows=... width=8)
   Filter: ((id + 0) = 5)
```
The index is sorted by `id`, not by `id + 0`, so Postgres falls back to a scan. Write `WHERE id = 5` instead.

**2. The query returns most of the table.** Jumping around via an index is slower than one straight read.

**3. The table is tiny.** One block is always cheaper to scan.

**4. A leading wildcard:** `WHERE name LIKE '%son'` can't use a normal index, because the sort order starts at the **beginning** of the text.

### The price of an index
| Effect | Detail |
|---|---|
| **Slower writes** | Every `INSERT`, `UPDATE`, or `DELETE` must also update each index |
| **More disk** | Each index is its own file |
| **More to maintain** | Dead entries pile up and need vacuuming (topic 144) |
| **Planner choice** | More indexes mean more plans to consider |

Read-heavy tables benefit a lot. Write-heavy tables with many indexes pay for it.

### Remove an index
```sql
DROP INDEX scan_demo_id_idx;
```
**Output:**
```
DROP INDEX
```
`DROP INDEX` removes only the index, and the table and its data are untouched.

> ⚠️ **Warning:** **Don't index everything.** Add an index for a **measured** slow query, then check with `EXPLAIN` that Postgres actually uses it.

> ⚠️ **Warning:** On a big production table, `CREATE INDEX` blocks writes while it builds. `CREATE INDEX CONCURRENTLY` avoids that, at the cost of taking longer.

> ⚠️ **Warning:** The planner decides whether to use an index. A new index sometimes isn't used, and `EXPLAIN` is how you find out.

> 🏆 **Golden Rule:** **An index is a sorted lookup table kept next to your data.** It makes reads fast and writes a little slower, so build the ones your queries actually use.




## 🌳 147. How an Index Works (theoretical only)

**What it does:** Explains **why** an index is so fast, using the structure behind PostgreSQL's default index: the **B-tree**. This topic is **theory only**, with no new queries until the cleanup at the end.
**Why it is used:** Once you can picture the tree, the rules from topic 146 (wildcards, expressions, write costs) stop being rules to memorize and become obvious.
**When to use it:** When you want to understand an index rather than just create one.

**Analogy:** A **multi-level directory in a building**. The lobby sign says "A to M: floor 2, N to Z: floor 3." The floor sign narrows it to a corridor, and the corridor sign names the room. Three quick glances, and you never searched the whole building.

### The idea in one sentence
**Keep the values sorted, then repeatedly split the search range into pieces.**

Sorted data lets you **skip** huge parts of it. Looking for 70 in a sorted list, you can start in the middle, see that 70 is higher, and **throw away the entire lower half**.

### The B-tree
```
                        ┌──────────────────────────┐
   ROOT page            │  1  │ 50000 │ 75000      │
                        └──┬─────┬───────┬─────────┘
                           │     │       │
         ┌─────────────────┘     │       └──────────────────┐
         ▼                       ▼                          ▼
   ┌──────────────┐      ┌───────────────┐        ┌──────────────────┐
   │ 1  │ 227│...│      │ 50000 │ ...   │        │ 75000 │ ...      │   LEAF pages
   └──┬───┬───────┘      └──────┬────────┘        └────────┬─────────┘
      │   │                     │                          │
      ▼   ▼                     ▼                          ▼
  (0,1) (1,1)  ...         ctid addresses            ctid addresses    → the table rows
```
| Part | Job |
|---|---|
| **Root page** | The starting point. Its entries say "values from here to here are down this way" |
| **Internal pages** | More signposts (only in larger indexes) |
| **Leaf pages** | The bottom level. Each entry is a **value plus a `ctid`** (topic 142) |
| **Pointers to the table** | A `ctid` leads to the exact block and row in the heap |

**Every node is one 8 KB page,** laid out like the pages in topic 143. A page holds a **sorted list of entries**, and Postgres can binary-search inside it.

### A lookup, step by step
Finding `id = 70000`:
```
1. Read the ROOT page.
   Binary-search its entries: 70000 falls between 50000 and 75000.
   → follow the pointer for "50000 and up".

2. Read the LEAF page.
   Binary-search its entries: find the entry 70000 → ctid (309,57).

3. Read the TABLE block 309 and pick up item 57.
   → done.
```
**Total: 2 index pages and 1 table block, 3 reads**, against 443 for a full scan (topic 145).

### Why the tree stays so shallow
A page of integer keys holds roughly **350 or more entries**, so each level fans out about 350 ways:

| Levels in the tree | Rows it can index (about) |
|---|---|
| 1 (just a root) | 350 |
| 2 (root + leaves) | 130,000 |
| 3 | 45 million |
| 4 | 16 billion |

Our 100,000-row index needs only **two levels**: one root page pointing at roughly 270 leaf pages. Going from 100,000 rows to 45 million rows adds just **one more page read**. That's the magic of a B-tree: the work grows with the **logarithm** of the table, not the table itself.

**Inside each page** the search is a binary search, about 8 or 9 comparisons for a page of 350 entries. A full lookup is around 20 comparisons in total, against 100,000 for a scan.

### The tree stays balanced
Every leaf is at **the same depth**, so every lookup costs the same. That's what the "B" is often said to stand for: **balanced**.

### What else the sorted leaves give you
| Capability | Why it works |
|---|---|
| **Equality:** `id = 5` | Walk down the tree |
| **Ranges:** `id BETWEEN 100 AND 200` | Find 100, then read neighboring leaf entries **in order** (leaf pages are linked) |
| **Sorting:** `ORDER BY id LIMIT 10` | The entries are **already sorted**, so no separate sort is needed |
| **Min and max:** `MIN(id)` | The first or last leaf entry |
| **Uniqueness:** `UNIQUE` | Look up the value, and if it's there, reject the insert |

### What the sorted structure **can't** do
| Query | Why it can't use the index |
|---|---|
| `WHERE name LIKE '%son'` | The sort order starts at the **front** of the text, and `%son` doesn't say where to start |
| `WHERE id + 0 = 5` | The tree is sorted by `id`, not by `id + 0` (topic 146) |
| `WHERE LOWER(name) = 'x'` | Sorted by `name`, not `LOWER(name)`. An **expression index** fixes this |
| `WHERE id <> 5` | Nearly every entry qualifies, so there's nothing to skip |
| A column that returns half the table | Hopping to thousands of blocks is slower than one straight scan |

### What happens when data changes
| Event | What the index does |
|---|---|
| `INSERT` | Find the right leaf, and add the entry in sorted position |
| Leaf page full | **Page split:** move half the entries to a new page and add a signpost to the parent. Splits can bubble up, and in rare cases make the tree one level taller |
| `UPDATE` of an indexed column | New row version, new index entry, old one left to vacuum (topic 143) |
| `DELETE` | The entry is marked dead, and `VACUUM` reclaims it later (topic 144) |

This is exactly why indexes **slow writes**: each change touches the table **and** every index on it.

### Other kinds of index (just the names)
| Type | Good for |
|---|---|
| **B-tree** (the default) | Equality, ranges, sorting. Covers most needs |
| **Hash** | Equality only |
| **GIN** | Arrays, JSON, full-text search |
| **GiST** | Geometry and nearest-neighbor search |
| **BRIN** | Huge tables whose values are naturally in order, with a tiny index |

### Review: why each rule from topic 146 follows
```
Sorted entries      →  jump to a value, skip the rest
Shallow tree        →  few page reads, even for huge tables
ctid at the leaf    →  one more hop to the heap block
Sorted by the column →  breaks if you change the column or wildcard the front
One entry per row   →  every write has more work to do
```

### Clean up
This is the end of the scan and index demos:
```sql
DROP TABLE IF EXISTS scan_demo;
```
**Output:**
```
DROP TABLE
```
(Dropping the table removes its index too.)

> ⚠️ **Warning:** The numbers here are **approximate**. The real fan-out depends on key size. A long text key fits fewer entries per page, so the tree gets taller sooner.

> ⚠️ **Warning:** Treat a B-tree as a **model**, not an exact picture. Real indexes also handle duplicates, concurrency, and cleanup in ways that go beyond this topic.

> 🏆 **Golden Rule:** **An index is a sorted, shallow tree whose leaves point at table rows.** Anything that keeps the search in sorted order is fast, and anything that scrambles the order (wildcards at the front, functions on the column) forces a full scan.





## 🛠️ 148. Creating an Index

**What it does:** `CREATE INDEX` builds a sorted lookup structure on one or more columns, so Postgres can find matching rows without reading the whole table (topics 146 and 147).
**Why it is used:** One statement can turn a slow full scan into a near-instant lookup.
**When to use it:** After you've **measured** a slow query that filters, joins, or sorts on a column.

**Analogy:** Adding a **tab to a thick binder**. The pages don't change, but now you can flip straight to the one you want.

### Build the practice table
```sql
DROP TABLE IF EXISTS people;

CREATE TABLE people AS
SELECT
  g AS id,
  'user' || g AS username,
  (ARRAY['ET','JP','US','FR','BR'])[1 + g % 5] AS country,
  NOW() - (g || ' minutes')::interval AS created_at
FROM generate_series(1, 100000) AS g;

ANALYZE people;
```
**Output:**
```
DROP TABLE
SELECT 100000
ANALYZE
```

### Before: a full scan
```sql
EXPLAIN SELECT * FROM people WHERE username = 'user500';
```
**Output (cost numbers will differ):**
```
 Seq Scan on people  (cost=0.00..... rows=1 width=...)
   Filter: (username = 'user500'::text)
```

### Create the index
```sql
CREATE INDEX people_username_idx ON people (username);
```
**Output:**
```
CREATE INDEX
```
### After: an index scan
```sql
EXPLAIN SELECT * FROM people WHERE username = 'user500';
```
**Output:**
```
 Index Scan using people_username_idx on people  (cost=0.42..8.44 rows=1 width=...)
   Index Cond: (username = 'user500'::text)
```
`Filter` became `Index Cond`, and the cost fell from a four-digit number to about 8.

### The syntax
```sql
CREATE INDEX index_name ON table_name (column);
```
| Part | Meaning |
|---|---|
| `index_name` | Your choice. The convention `table_column_idx` makes it easy to recognize |
| `table_name (column)` | Which column the sorted structure is built on |

### Variations
| You want | Write |
|---|---|
| Several columns together | `CREATE INDEX people_country_created_idx ON people (country, created_at);` |
| A uniqueness rule too | `CREATE UNIQUE INDEX people_id_key ON people (id);` |
| Case-insensitive lookups | `CREATE INDEX people_username_lower_idx ON people (LOWER(username));` |
| No error if it exists | `CREATE INDEX IF NOT EXISTS ...` |
| Build without blocking writes | `CREATE INDEX CONCURRENTLY ...` |

**A multi-column index.** Column order matters, because the index is sorted by the **first** column, then the second:
```sql
CREATE INDEX people_country_created_idx ON people (country, created_at);
```
**Output:**
```
CREATE INDEX
```
It helps queries that filter on `country`, or on `country` **and** `created_at`. A query that filters on `created_at` **alone** generally can't use it efficiently, like a phone book sorted by last name then first name being no help for finding a first name.

**An expression index** fixes the problem from topic 147:
```sql
CREATE INDEX people_username_lower_idx ON people (LOWER(username));

EXPLAIN SELECT * FROM people WHERE LOWER(username) = 'user500';
```
**Output:**
```
CREATE INDEX
 Index Scan using people_username_lower_idx on people  (cost=... rows=1 width=...)
   Index Cond: (lower(username) = 'user500'::text)
```
The query must use the **same expression** as the index.

**A unique index** rejects duplicates:
```sql
CREATE UNIQUE INDEX people_id_key ON people (id);

INSERT INTO people (id, username, country, created_at) VALUES (5, 'dup', 'ET', NOW());
```
**Output:**
```
CREATE INDEX
ERROR:  duplicate key value violates unique constraint "people_id_key"
DETAIL:  Key (id)=(5) already exists.
```
The message says "constraint" even though we made an index.

### See your indexes
```sql
\d people
```
**Output (the part that matters):**
```
Indexes:
    "people_country_created_idx" btree (country, created_at)
    "people_id_key" UNIQUE, btree (id)
    "people_username_idx" btree (username)
    "people_username_lower_idx" btree (lower(username))
```
`\di` lists every index in the database, and `\di+` adds sizes.

### Remove an index
```sql
DROP INDEX people_username_lower_idx;
```
**Output:**
```
DROP INDEX
```
The table and its data are untouched.

### Without a name
```sql
CREATE INDEX ON people (country);
```
Postgres names it for you (`people_country_idx`), but explicit names are easier to find later.

> ⚠️ **Warning:** `CREATE INDEX` **blocks writes** to the table while it builds. On a big production table use `CREATE INDEX CONCURRENTLY`, which is slower and can't run inside a transaction block.

> ⚠️ **Warning:** Build an index on an **unsorted prefix** and you may find it's never used. Always check the plan with `EXPLAIN` afterwards.

> ⚠️ **Warning:** A unique index fails to build if the column already contains duplicates (topic 100). Fix the data first.

> 🏆 **Golden Rule:** **Create the index, then prove it with `EXPLAIN`.** If the plan still says `Seq Scan`, the index isn't helping that query.





## 📏 149. Benchmarking Queries

**What it does:** Shows how to **measure** whether a change (usually an index) actually made a query faster, using `EXPLAIN ANALYZE`, `\timing`, `BUFFERS`, and `pgbench`.
**Why it is used:** Intuition about performance is often wrong. A benchmark turns "I think it's faster" into numbers you can compare.
**When to use it:** Before adding an index (to see the problem) and after (to prove the fix).

**Analogy:** A **stopwatch and a notebook**. You time the race before the new shoes, you time it again after, and you only believe the shoes if the numbers say so.

### Setup
This uses the `people` table from topic 148 (rebuild it there if you dropped it). Remove the username index so we have a "before":
```sql
DROP INDEX IF EXISTS people_username_idx;
DROP INDEX IF EXISTS people_username_lower_idx;
```
**Output:**
```
DROP INDEX
DROP INDEX
```

### The measuring tools
| Tool | Measures | Notes |
|---|---|---|
| `\timing on` | Total time as `psql` sees it | Includes sending the result |
| `EXPLAIN` | The **plan** and **estimated** cost | Doesn't run the query |
| `EXPLAIN ANALYZE` | The plan plus **real** time and row counts | **Runs** the query |
| `EXPLAIN (ANALYZE, BUFFERS)` | Adds the **blocks** touched | The most reliable "how much work" number |
| `pgbench` | Throughput under many repeated or concurrent runs | Ships with PostgreSQL |
| `pg_stat_statements` | Real queries from your running app | An extension, needs setup |

### Benchmark 1: no index
```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM people WHERE username = 'user77777';
```
**Output (times will differ):**
```
 Seq Scan on people  (cost=... rows=1 width=...) (actual time=x.xxx..xx.xxx rows=1 loops=1)
   Filter: (username = 'user77777'::text)
   Rows Removed by Filter: 99999
   Buffers: shared hit=7xx
 Planning Time: 0.xxx ms
 Execution Time: xx.xxx ms
```
`Buffers: shared hit=7xx` is roughly **every block in the table**, and `Rows Removed by Filter: 99999` is the waste (topic 145).

### Benchmark 2: with the index
```sql
CREATE INDEX people_username_idx ON people (username);

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM people WHERE username = 'user77777';
```
**Output (times will differ):**
```
CREATE INDEX
 Index Scan using people_username_idx on people  (cost=0.42..8.44 rows=1 width=...) (actual time=0.0xx..0.0xx rows=1 loops=1)
   Index Cond: (username = 'user77777'::text)
   Buffers: shared hit=4
 Planning Time: 0.xxx ms
 Execution Time: 0.0xx ms
```
### The comparison
| | No index | With index |
|---|---|---|
| Plan | `Seq Scan` | `Index Scan` |
| Rows removed by filter | 99,999 | none |
| Blocks touched | about 700 | a handful |
| Execution time | milliseconds to tens of ms | a small fraction of a millisecond |

**The block count is the most stable number.** Time varies from run to run, but "about 700 blocks versus 4" doesn't.

### Rules for a fair benchmark
| Rule | Why |
|---|---|
| Run each query **several times** | The first run is often slow (a cold cache) |
| Compare **plans first**, then times | A new plan shape explains a new time |
| Change **one thing** at a time | Otherwise you won't know what helped |
| `ANALYZE` after a bulk load | The planner needs fresh statistics (topic 140) |
| Use **realistic data volume** | A tiny table always looks fast |
| Use the **same query and values** | Don't compare a rare value with a common one |
| Look at the **median**, not the best run | One lucky run proves nothing |

### Skip the timing overhead when you only want the plan details
```sql
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT * FROM people WHERE username = 'user77777';
```
`TIMING OFF` leaves out per-step timings, which have their own overhead on some systems. You still get row counts and buffers.

### Load testing with `pgbench`
Save this as `lookup.sql` (it picks a random id each time):
```sql
\set id random(1, 100000)
SELECT * FROM people WHERE id = :id;
```
Run it for 10 seconds with 4 clients, skipping the default setup:
```bash
pgbench -U postgres -d social_app -n -c 4 -T 10 -f lookup.sql
```
**Output (typical shape, numbers will differ):**
```
number of transactions actually processed: ...
latency average = ... ms
tps = ... (without initial connection time)
```
**`tps`** is transactions per second. Run it before and after adding an index and compare.

### Measure your real app: `pg_stat_statements`
It records every query shape with call counts and times, but it needs a one-time setup:
```
# postgresql.conf, then restart the server
shared_preload_libraries = 'pg_stat_statements'
```
```sql
CREATE EXTENSION pg_stat_statements;

SELECT calls, ROUND(mean_exec_time::numeric, 2) AS avg_ms, LEFT(query, 60) AS query
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 5;
```
This shows your **slowest** queries as the app really runs them, which is a better place to start than guessing.

> ⚠️ **Warning:** **`EXPLAIN ANALYZE` actually runs the query.** For `UPDATE` and `DELETE`, wrap it in `BEGIN` ... `ROLLBACK` (topic 140).

> ⚠️ **Warning:** A fast result on a **warm cache** may not match a cold start after a restart. Test both if it matters.

> ⚠️ **Warning:** A benchmark on your laptop isn't your production server. Use the numbers to **compare**, not to predict exact times.

> 🏆 **Golden Rule:** **Measure before, change one thing, measure after.** Trust the plan and the blocks touched first, and the milliseconds second.




## ⚠️ 150. Downsides of Indexes

**What it does:** Shows what indexes **cost**: slower writes, extra disk space, ongoing maintenance, and indexes that are never used.
**Why it is used:** Indexes make reads faster, so the temptation is to add them everywhere. Every one is a tax you pay on **every write**.
**When to use it:** Before adding an index, and whenever a table feels slow to write to.

**Analogy:** Each extra **tab on a binder** helps you find pages quickly, but every time you add a page, you must update every tab's list. A binder with 30 tabs is slow to file into.

### Cost 1: slower writes
Create two identical tables, one plain and one with three indexes, and time the same bulk insert:
```sql
\timing on

CREATE TABLE ins_plain (id INT, name TEXT, country TEXT);
CREATE TABLE ins_indexed (id INT, name TEXT, country TEXT);

CREATE INDEX ON ins_indexed (id);
CREATE INDEX ON ins_indexed (name);
CREATE INDEX ON ins_indexed (country);

INSERT INTO ins_plain
SELECT g, 'user' || g, 'c' || (g % 5) FROM generate_series(1, 200000) AS g;

INSERT INTO ins_indexed
SELECT g, 'user' || g, 'c' || (g % 5) FROM generate_series(1, 200000) AS g;
```
**Output (your times will differ):**
```
CREATE TABLE
CREATE TABLE
CREATE INDEX
CREATE INDEX
CREATE INDEX
INSERT 0 200000
Time: xxx.xxx ms
INSERT 0 200000
Time: x,xxx.xxx ms
```
The indexed table is typically **several times slower** for the same insert, because each row is also written into three trees. `UPDATE` and `DELETE` pay too.

### Cost 2: disk space
```sql
SELECT
  pg_size_pretty(pg_relation_size('ins_indexed')) AS table_size,
  pg_size_pretty(pg_indexes_size('ins_indexed')) AS indexes_size;
```
**Output (roughly, yours may differ):**
```
 table_size | indexes_size
------------+--------------
 10 MB      | 11 MB
(1 row)
```
Here the three indexes take **about as much space as the table itself**. They're also loaded into memory, competing with table data.

### Cost 3: some indexes are never used
**Low-selectivity columns** (few distinct values) don't help:
```sql
CREATE TABLE lowsel AS
SELECT g AS id, (g % 2 = 0) AS is_even FROM generate_series(1, 100000) AS g;

CREATE INDEX ON lowsel (is_even);
ANALYZE lowsel;

EXPLAIN SELECT * FROM lowsel WHERE is_even;
```
**Output (the planner chooses this, so yours should match):**
```
 Seq Scan on lowsel  (cost=... rows=5xxxx width=...)
   Filter: is_even
```
Half the table matches, so jumping around through an index would be slower than one straight read. The index is built, paid for on every write, and **ignored**.

### Find indexes that aren't used
```sql
SELECT
  relname AS table_name,
  indexrelname AS index_name,
  idx_scan AS times_used,
  pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes
ORDER BY idx_scan, pg_relation_size(indexrelid) DESC
LIMIT 5;
```
**Output (yours will show your own indexes):**
```
 table_name |      index_name       | times_used | size
------------+-----------------------+------------+--------
 lowsel     | lowsel_is_even_idx    |          0 | 696 kB
 ins_indexed| ins_indexed_country_idx|         0 | 1432 kB
 ...
```
`times_used = 0` counts scans since the statistics were last reset, so check on a database that's been running real traffic. **Don't drop indexes that enforce a `UNIQUE` or `PRIMARY KEY` rule** (topic 152), even if they're never scanned.

### Cost 4: upkeep
| Cost | Detail |
|---|---|
| **Bloat** | Updates and deletes leave dead index entries until `VACUUM` (topic 144) |
| **Rebuilds** | A bloated index can be rebuilt with `REINDEX INDEX name;` |
| **More plans** | The planner has more choices to weigh |
| **Slower updates to indexed columns** | Updating an indexed column forces new index entries |

### When **not** to add an index
| Situation | Why |
|---|---|
| A tiny table | One block is cheaper to scan |
| A column with very few distinct values (a boolean, a status) | The index rarely beats a scan |
| A write-heavy table with rare reads | You pay the cost, and get little back |
| A column you never filter, join, or sort by | Nothing will use it |
| A query that returns most of the table | A scan is the cheapest read |

### When an index is worth it
| Situation | Why |
|---|---|
| Lookups of **a few rows** in a **big** table | The index turns a full scan into a handful of reads |
| Foreign key columns used in joins (topic 130) | Joins and cascading deletes need them |
| `ORDER BY ... LIMIT` on an indexed column | The index is already sorted |

### Clean up
```sql
DROP TABLE IF EXISTS ins_plain, ins_indexed, lowsel;
```
**Output:**
```
DROP TABLE
```

> ⚠️ **Warning:** **Every index is paid for on every `INSERT`, `UPDATE`, and `DELETE`.** Ten indexes means ten extra writes per change.

> ⚠️ **Warning:** The planner decides whether an index is used. Check the plan with `EXPLAIN` instead of assuming (topic 146).

> ⚠️ **Warning:** Dropping an index on a busy table can briefly block queries. `DROP INDEX CONCURRENTLY` avoids that.

> 🏆 **Golden Rule:** **Index for a measured read problem, and review them regularly.** An index that's never used is pure cost.



## 🧰 151. Index Types

**What it does:** Covers the **kinds** of index PostgreSQL offers (**B-tree, Hash, GIN, GiST, BRIN**) and the **variations** you can build on top (unique, multi-column, expression, partial, covering).
**Why it is used:** A B-tree handles most work, but some data (arrays, text search, huge ordered tables) is better served by a specialist.
**When to use it:** When a plain index doesn't fit the data or the query.

**Analogy:** A **toolbox**. A hammer (B-tree) does most jobs, but a screwdriver or a wrench sometimes fits better.

### The index types
| Type | Best for | Supports |
|---|---|---|
| **B-tree** (default) | Almost everything | `=`, `<`, `>`, `BETWEEN`, sorting, `LIKE 'abc%'` (with the right collation or operator class) |
| **Hash** | Plain equality | `=` only |
| **GIN** | Many values inside one cell: arrays, `jsonb`, full-text search | `@>`, `<@`, `&&`, `@@` |
| **GiST** | Geometry, ranges, nearest-neighbor, some text search | Overlap, containment, distance |
| **SP-GiST** | Special partitioned data, such as phone-number or IP-style prefixes | Specialized operators |
| **BRIN** | Huge tables whose values follow the **physical order** (timestamps, ids) | Ranges, with a tiny index |

If you write `CREATE INDEX` with no type, you get a B-tree.

### Choose a type with `USING`
```sql
CREATE INDEX name ON table USING method (column);
```

### Hash: equality only
```sql
CREATE INDEX people_username_hash_idx ON people USING HASH (username);
```
**Output:**
```
CREATE INDEX
```
It can't do ranges or sorting, and a B-tree is usually just as fast for equality. Hash indexes have been crash-safe since PostgreSQL 10.

### GIN: arrays, JSON, and text
```sql
CREATE TABLE docs (id SERIAL PRIMARY KEY, title TEXT, tags TEXT[]);

INSERT INTO docs (title, tags)
VALUES ('Trip', ARRAY['travel', 'food']), ('Notes', ARRAY['work']), ('Menu', ARRAY['food']);

CREATE INDEX docs_tags_gin_idx ON docs USING GIN (tags);

SELECT title FROM docs WHERE tags @> ARRAY['food'] ORDER BY id;
```
**Output:**
```
CREATE TABLE
INSERT 0 3
CREATE INDEX
 title
-------
 Trip
 Menu
(2 rows)
```
`@>` means "contains." A B-tree can't index inside an array, and GIN can. On three rows Postgres will scan anyway, and the index starts paying off as the table grows. GIN also powers full-text search, such as `to_tsvector('english', body) @@ to_tsquery('travel')`.

### BRIN: a tiny index for huge, ordered tables
In `people`, `created_at` was generated in order, so its values follow the physical order of the file. Compare the two index types:
```sql
CREATE INDEX people_created_btree_idx ON people (created_at);
CREATE INDEX people_created_brin_idx ON people USING BRIN (created_at);

SELECT indexname, pg_size_pretty(pg_relation_size(indexname::regclass)) AS size
FROM pg_indexes
WHERE indexname LIKE 'people_created_%'
ORDER BY indexname;
```
**Output (sizes are approximate):**
```
        indexname         |  size
--------------------------+---------
 people_created_brin_idx  | 24 kB
 people_created_btree_idx | 2208 kB
(2 rows)
```
A BRIN index stores only the **minimum and maximum of each range of blocks**, so it's hundreds of times smaller. It works only when the column's order matches the table's physical order, and it narrows the search to **blocks that might match**, rather than finding exact rows.

### Variations that work with any type
**Partial index:** index only the rows you query:
```sql
CREATE INDEX people_et_created_idx ON people (created_at) WHERE country = 'ET';
```
It's smaller and cheaper to maintain. A query must include the same `WHERE country = 'ET'` condition to use it.

**Covering index (`INCLUDE`):** store extra columns so a query can be answered **from the index alone** (an index-only scan):
```sql
CREATE INDEX people_country_inc_idx ON people (country) INCLUDE (username);
```
**Unique, multi-column, and expression indexes** were covered in topic 148.

### Quick chooser
| Data or query | Use |
|---|---|
| Normal lookups, ranges, sorting | **B-tree** |
| Rows in a few categories, you query only one | **Partial** B-tree |
| `tags @> ...`, JSON, full-text | **GIN** |
| Spatial or range overlap, nearest neighbor | **GiST** |
| Billions of rows in time order | **BRIN** |
| Equality only, and you have a reason | **Hash** |

### Clean up the experiment
```sql
DROP TABLE IF EXISTS docs;
DROP INDEX IF EXISTS people_username_hash_idx, people_created_brin_idx,
  people_created_btree_idx, people_et_created_idx, people_country_inc_idx;
```
**Output:**
```
DROP TABLE
DROP INDEX
```

> ⚠️ **Warning:** **Don't pick an exotic type because it sounds clever.** Start with a B-tree and switch only when the data or the plan tells you to.

> ⚠️ **Warning:** A partial index is used only when your query's `WHERE` **implies** the index's `WHERE`. A mismatch means it's silently ignored.

> ⚠️ **Warning:** BRIN gives wrong expectations on data that isn't physically ordered. If rows are inserted or updated randomly, it narrows almost nothing.

> ⚠️ **Warning:** Some types need an **extension** or a special operator class. For example, `pg_trgm` helps `LIKE '%text%'`, and `btree_gist` allows more combinations. Check the PostgreSQL docs for your version.

> 🏆 **Golden Rule:** **B-tree by default.** Reach for GIN when one cell holds many values, BRIN when a huge table is naturally ordered, and partial indexes when you only ever query a slice.




## 🤖 152. Automatically Generated Indexes

**What it does:** Shows which constraints make Postgres **build an index for you**, and which don't. `PRIMARY KEY` and `UNIQUE` create one automatically. Foreign keys, `NOT NULL`, `CHECK`, and `DEFAULT` do not.
**Why it is used:** Knowing what you already have stops you from adding duplicates, and from forgetting the indexes you do need.
**When to use it:** Before adding any index, and when auditing a schema.

**Analogy:** Some furniture **comes with its own shelf**: a desk with built-in drawers (primary key, unique). Other items, like a lamp (foreign key), need a shelf bought separately.

### Clean up, then look at the real schema
Drop the practice tables from the earlier topics, so only the `social_app` tables remain:
```sql
DROP TABLE IF EXISTS people, docs;
```
**Output:**
```
DROP TABLE
```
```sql
SELECT tablename, indexname
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```
**Output (21 rows, the order may differ on your system):**
```
   tablename   |            indexname
---------------+---------------------------------
 comments      | comments_pkey
 comments      | comments_post_id_idx
 comments      | comments_user_id_idx
 followers     | followers_follower_id_idx
 followers     | followers_pkey
 hashtags      | hashtags_pkey
 hashtags      | hashtags_title_key
 likes         | likes_comment_id_idx
 likes         | likes_pkey
 likes         | likes_post_id_idx
 likes         | likes_user_comment_idx
 likes         | likes_user_post_idx
 post_hashtags | post_hashtags_hashtag_id_idx
 post_hashtags | post_hashtags_pkey
 posts         | posts_pkey
 posts         | posts_user_id_idx
 tags          | tags_pkey
 tags          | tags_post_id_user_id_key
 tags          | tags_user_id_idx
 users         | users_pkey
 users         | users_username_key
(21 rows)
```

### Which of these did Postgres make?
Constraints that create an index (`p` is primary key, `u` is unique):
```sql
SELECT conrelid::regclass AS table_name, conname, contype
FROM pg_constraint
WHERE contype IN ('p', 'u') AND connamespace = 'public'::regnamespace
ORDER BY 1, 2;
```
**Output (11 rows, the order may differ):**
```
  table_name   |         conname          | contype
---------------+--------------------------+---------
 comments      | comments_pkey            | p
 followers     | followers_pkey           | p
 hashtags      | hashtags_pkey            | p
 hashtags      | hashtags_title_key       | u
 likes         | likes_pkey               | p
 post_hashtags | post_hashtags_pkey       | p
 posts         | posts_pkey               | p
 tags          | tags_pkey                | p
 tags          | tags_post_id_user_id_key | u
 users         | users_pkey               | p
 users         | users_username_key       | u
(11 rows)
```
**Of the 21 indexes, 11 came from constraints and 10 we created by hand.**

### The rules
| You declare | Index created automatically? | Name Postgres gives it |
|---|---|---|
| `PRIMARY KEY` | ✅ Yes | `table_pkey` |
| `UNIQUE` | ✅ Yes | `table_column_key` |
| `FOREIGN KEY` | ❌ **No** | (none) |
| `NOT NULL`, `CHECK`, `DEFAULT` | ❌ No | (none) |
| `SERIAL` / identity | ❌ No (the primary key does it) | (none) |

### Foreign keys are the classic gap
A foreign key only **checks** values (topic 27). It doesn't speed up queries on the column. In our schema we added those indexes by hand (topics 130 to 134):

| Foreign key column | Index we added |
|---|---|
| `posts.user_id` | `posts_user_id_idx` |
| `comments.post_id`, `comments.user_id` | `comments_post_id_idx`, `comments_user_id_idx` |
| `likes.post_id`, `likes.comment_id` | `likes_post_id_idx`, `likes_comment_id_idx` |
| `tags.user_id` | `tags_user_id_idx` |
| `post_hashtags.hashtag_id` | `post_hashtags_hashtag_id_idx` |
| `followers.follower_id` | `followers_follower_id_idx` |

You need them for **two** reasons: finding "all comments on this post," and `ON DELETE CASCADE`, which must find every child row of the deleted parent.

### Why some foreign keys don't need an extra index
A multi-column index serves its **first** column too (topic 148):

| Table | Existing index | Covers lookups by |
|---|---|---|
| `followers` | `followers_pkey (leader_id, follower_id)` | `leader_id` (so we only added `follower_id`) |
| `post_hashtags` | `post_hashtags_pkey (post_id, hashtag_id)` | `post_id` (so we only added `hashtag_id`) |
| `tags` | `tags_post_id_user_id_key (post_id, user_id)` | `post_id` (so we only added `user_id`) |

### Don't duplicate what you already have
```sql
-- users.username is already UNIQUE, so it already has an index.
CREATE INDEX users_username_dup_idx ON users (username);
```
**Output:**
```
CREATE INDEX
```
It succeeds, but you now maintain **two** identical indexes (topic 150). Undo it:
```sql
DROP INDEX users_username_dup_idx;
```
**Output:**
```
DROP INDEX
```

### You can't drop a constraint's index directly
```sql
DROP INDEX users_username_key;
```
**Output:**
```
ERROR:  cannot drop index users_username_key because constraint users_username_key on table users requires it
HINT:  You can drop constraint users_username_key on table users instead.
```
Drop the **constraint**, and its index goes too:
```sql
ALTER TABLE users DROP CONSTRAINT users_username_key;
```
Only do that if you truly want to lose the uniqueness rule. To put it back, run `ALTER TABLE users ADD CONSTRAINT users_username_key UNIQUE (username);`.

### Unique constraint or unique index?
| | `UNIQUE` constraint | `CREATE UNIQUE INDEX` |
|---|---|---|
| **Enforces uniqueness** | ✅ | ✅ |
| **Creates an index** | ✅ Automatically | ✅ It **is** the index |
| **Can be a foreign key target** | ✅ | ❌ |
| **Can be partial or on an expression** | ❌ | ✅ |
| **Shows in** | `pg_constraint` and `pg_indexes` | `pg_indexes` only |

We used the partial form for likes (`likes_user_post_idx`) because a plain constraint can't have a `WHERE` (topic 132).

### An audit checklist
| Check | Question |
|---|---|
| Primary keys | Does every table have one? |
| Foreign keys | Does each have an index, either its own or as the first column of another? |
| Unique rules | Are they constraints or unique indexes, and are any duplicated? |
| Unused indexes | Does `pg_stat_user_indexes` show any at zero scans? (topic 150) |

> ⚠️ **Warning:** **Foreign keys don't get an automatic index.** Without one, joins and cascading deletes on a big table can be slow.

> ⚠️ **Warning:** Don't drop a primary key or unique index just because `idx_scan` is zero. It's **enforcing a rule** (topic 150).

> ⚠️ **Warning:** Prisma creates the primary key and unique indexes from your schema, but foreign key indexes may need `@@index([...])`. Check the Prisma docs for your version.

> 🏆 **Golden Rule:** **Primary keys and unique constraints give you an index for free. Foreign keys don't.** List what you already have before adding anything, and avoid duplicates.





