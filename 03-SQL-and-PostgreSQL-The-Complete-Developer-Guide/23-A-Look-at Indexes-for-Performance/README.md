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