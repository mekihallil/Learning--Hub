## 📦 175. Materialized Views

**What it does:** A **materialized view** is a saved query whose **result is stored** like a table. It stays the same until you **refresh** it.
**Why it is used:** Some queries are slow because they join and count big tables. Calculating once and reading many times is much faster.
**When to use it:** Dashboards, reports, and leaderboards where slightly old data is fine.

**Analogy:** A **printed report**. Reading it is instant, but it shows the numbers from when it was printed.

### Try one
```sql
\c social_app

CREATE MATERIALIZED VIEW post_counts AS
SELECT user_id, COUNT(*) AS posts
FROM posts
GROUP BY user_id;

SELECT * FROM post_counts ORDER BY user_id;
```
**Output:**
```
SELECT 7
 user_id | posts
---------+-------
       1 |     2
       2 |     2
       5 |     3
       6 |     1
       7 |     2
       8 |     1
      10 |     1
(7 rows)
```
`SELECT 7` means 7 rows were **stored**. List materialized views with `\dm`.

### View vs materialized view
| | View (topic 167) | Materialized view |
|---|---|---|
| Stores rows | ❌ | ✅ |
| Always current | ✅ | ❌ until refreshed |
| Can have indexes | ❌ | ✅ |
| Reading it | Runs the query each time | Reads stored rows |

### The plan for this section
| Topic | Step |
|---|---|
| 176 | Group activity by **week** |
| 177 | Fill in empty weeks with a **left join** |
| 178 | Write the **slow** weekly report |
| 179 | Turn it into a materialized view, and refresh it |

### Clean up
```sql
DROP MATERIALIZED VIEW post_counts;
```
**Output:**
```
DROP MATERIALIZED VIEW
```

> ⚠️ **Warning:** The stored data goes **stale**. Decide how often to refresh (topic 179).

> 🏆 **Golden Rule:** **A materialized view trades freshness for speed.** Use it when the same slow answer is read again and again.




## 📅 176. Grouping by Week

**What it does:** `date_trunc('week', timestamp)` rounds a timestamp **down to the start of its week** (a Monday), so rows from the same week share one value you can `GROUP BY`.
**Why it is used:** Reports are usually "per week" or "per month," not per exact second.
**When to use it:** Any activity-over-time question.

**Analogy:** Sorting receipts into **weekly envelopes**.

### Set up dated data
This spreads the rows over several weeks. `SET TIME ZONE` matters, because week boundaries depend on the time zone:
```sql
SET TIME ZONE 'UTC';

UPDATE posts SET created_at = (CASE id
  WHEN 1 THEN '2026-10-06 10:00+00' WHEN 2 THEN '2026-10-07 10:00+00'
  WHEN 3 THEN '2026-10-08 10:00+00' WHEN 4 THEN '2026-10-13 10:00+00'
  WHEN 5 THEN '2026-10-14 10:00+00' WHEN 6 THEN '2026-10-15 10:00+00'
  WHEN 7 THEN '2026-10-16 10:00+00' WHEN 8 THEN '2026-10-27 10:00+00'
  WHEN 9 THEN '2026-10-28 10:00+00' WHEN 10 THEN '2026-10-29 10:00+00'
  WHEN 11 THEN '2026-10-30 10:00+00' ELSE '2026-11-02 10:00+00' END)::timestamptz;

UPDATE comments SET created_at = (CASE id
  WHEN 1 THEN '2026-10-06 10:00+00' WHEN 2 THEN '2026-10-07 10:00+00'
  WHEN 3 THEN '2026-10-14 10:00+00' WHEN 4 THEN '2026-10-14 10:00+00'
  ELSE '2026-10-28 10:00+00' END)::timestamptz;

UPDATE likes SET created_at = (CASE
  WHEN id BETWEEN 1 AND 5 THEN '2026-10-07 10:00+00'
  WHEN id BETWEEN 6 AND 8 THEN '2026-10-08 10:00+00'
  WHEN id BETWEEN 9 AND 13 THEN '2026-10-14 10:00+00'
  WHEN id = 14 THEN '2026-10-16 10:00+00'
  ELSE '2026-10-29 10:00+00' END)::timestamptz;
```
**Output:**
```
SET
UPDATE 12
UPDATE 5
UPDATE 17
```

### Group posts by week
```sql
SELECT date_trunc('week', created_at)::date AS week_start, COUNT(*) AS posts
FROM posts
GROUP BY week_start
ORDER BY week_start;
```
**Output:**
```
 week_start | posts
------------+-------
 2026-10-05 |     3
 2026-10-12 |     4
 2026-10-26 |     4
 2026-11-02 |     1
(4 rows)
```
Run the same query on `comments` and `likes`, and expect:

| week_start | posts | comments | likes |
|---|---|---|---|
| 2026-10-05 | 3 | 2 | 8 |
| 2026-10-12 | 4 | 2 | 6 |
| 2026-10-19 | **missing** | **missing** | **missing** |
| 2026-10-26 | 4 | 1 | 3 |
| 2026-11-02 | 1 | 0 | 0 |

Week `2026-10-19` has no rows, so `GROUP BY` can't show it (topic 177).

### Other units
| Write | Rounds down to |
|---|---|
| `date_trunc('day', ts)` | Midnight |
| `date_trunc('week', ts)` | **Monday** 00:00 |
| `date_trunc('month', ts)` | The 1st of the month |
| `date_trunc('year', ts)` | January 1st |

> ⚠️ **Warning:** On a `timestamptz`, `date_trunc` uses your **session time zone**. Different zones can put the same moment in different weeks.

> ⚠️ **Warning:** Weeks start on **Monday**, and weeks with no rows **disappear** from `GROUP BY` results.

> 🏆 **Golden Rule:** **`date_trunc` turns a moment into a bucket.** Group by the bucket.





## 🔁 177. Reminder on Left Joins

**What it does:** Shows how a **`LEFT JOIN`** (topic 42) fills the **empty weeks** from topic 176, by starting from a full list of weeks and attaching the counts.
**Why it is used:** An inner join, or a plain `GROUP BY`, drops weeks with no activity. A report with missing weeks is misleading.
**When to use it:** Any time every item in a list must appear, even with no matches.

**Analogy:** A **class roll call**. Everyone is on the list, whether or not they handed in homework.

### Step 1: a list of every week
```sql
SELECT generate_series('2026-10-05'::date, '2026-11-02'::date, interval '1 week')::date AS week_start;
```
**Output:**
```
 week_start
------------
 2026-10-05
 2026-10-12
 2026-10-19
 2026-10-26
 2026-11-02
(5 rows)
```

### Step 2: left join the counts
```sql
WITH weeks AS (
  SELECT generate_series('2026-10-05'::date, '2026-11-02'::date, interval '1 week')::date AS week_start
),
posts_per_week AS (
  SELECT date_trunc('week', created_at)::date AS week_start, COUNT(*) AS posts
  FROM posts
  GROUP BY 1
)
SELECT w.week_start, COALESCE(p.posts, 0) AS posts
FROM weeks AS w
LEFT JOIN posts_per_week AS p USING (week_start)
ORDER BY w.week_start;
```
**Output:**
```
 week_start | posts
------------+-------
 2026-10-05 |     3
 2026-10-12 |     4
 2026-10-19 |     0
 2026-10-26 |     4
 2026-11-02 |     1
(5 rows)
```
`2026-10-19` is back, with `0`. `COALESCE(x, 0)` turns the missing `NULL` into `0` (topic 71).

### Join types, for this job
| Join | Weeks with no posts |
|---|---|
| `JOIN` | ❌ Dropped (4 rows) |
| `LEFT JOIN` from the weeks list | ✅ Kept, with `NULL`, so `COALESCE` to 0 |

### The pattern
```
1. Build the full list         (the left side)
2. Summarize each table ONCE   (one row per week)
3. LEFT JOIN the summaries     (then COALESCE the gaps)
```
Summarizing **before** joining stops rows from multiplying (topic 71).

> ⚠️ **Warning:** After a `LEFT JOIN`, `COUNT(*)` counts the empty row too. Use `COUNT(column)` from the joined table (topic 53).

> ⚠️ **Warning:** A `WHERE` on a right-table column can quietly turn a `LEFT JOIN` back into an inner join (topic 43).

> 🏆 **Golden Rule:** **Start from the complete list, then `LEFT JOIN` the data to it.**





## 🐌 178. Writing a Slow Query

**What it does:** Builds the **weekly activity report** (posts, comments, and likes per week) in a way that works but is **slow at scale**, so you can see **why** and what to fix.
**Why it is used:** You learn to recognize a slow shape before it hits production.
**When to use it:** As the "before" picture for topic 179.

**Analogy:** **Re-counting the whole warehouse** once for every question, instead of counting once and writing it down.

### The slow query
```sql
WITH bounds AS (
  SELECT date_trunc('week', MIN(created_at))::date AS first_week,
         date_trunc('week', MAX(created_at))::date AS last_week
  FROM posts
),
weeks AS (
  SELECT generate_series(first_week, last_week, interval '1 week')::date AS week_start
  FROM bounds
)
SELECT
  w.week_start,
  (SELECT COUNT(*) FROM posts p    WHERE date_trunc('week', p.created_at)::date = w.week_start) AS posts,
  (SELECT COUNT(*) FROM comments c WHERE date_trunc('week', c.created_at)::date = w.week_start) AS comments,
  (SELECT COUNT(*) FROM likes l    WHERE date_trunc('week', l.created_at)::date = w.week_start) AS likes
FROM weeks AS w
ORDER BY w.week_start;
```
**Output:**
```
 week_start | posts | comments | likes
------------+-------+----------+-------
 2026-10-05 |     3 |        2 |     8
 2026-10-12 |     4 |        2 |     6
 2026-10-19 |     0 |        0 |     0
 2026-10-26 |     4 |        1 |     3
 2026-11-02 |     1 |        0 |     0
(5 rows)
```
The answer is correct: the totals are 12 posts, 5 comments, and 17 likes.

### Why it's slow
```sql
EXPLAIN ANALYZE <the query above>;
```
**Output (the shape; times will differ):**
```
 Sort  (...)
   ->  CTE Scan on weeks w  (...)
         SubPlan 1
           ->  Aggregate  (actual time=... loops=5)
                 ->  Seq Scan on posts p  (actual time=... loops=5)
                       Filter: ((date_trunc('week'::text, created_at))::date = w.week_start)
         SubPlan 2 ... Seq Scan on comments c  (... loops=5)
         SubPlan 3 ... Seq Scan on likes l     (... loops=5)
 Execution Time: x.xxx ms
```
| Problem | Effect |
|---|---|
| **`loops=5`** on each subplan | Each table is scanned **once per week**: 5 weeks x 3 tables = **15 scans** |
| `date_trunc(...)` on the **column** | An index on `created_at` **can't be used** (topic 146) |
| The work grows with **weeks x rows** | Two years of weeks (104) on millions of rows is painful |

On 34 rows this runs instantly. The shape is the problem, not the size.

### How a faster version works
Summarize each table **once**, then join (the pattern from topic 177). Even then, a report over millions of rows can take seconds, which is where a materialized view comes in.

> ⚠️ **Warning:** **A correlated subquery runs once per outer row.** Watch `loops=` in `EXPLAIN ANALYZE` (topic 75).

> ⚠️ **Warning:** Test performance on **realistic row counts**. Small seed data hides slow shapes.

> 🏆 **Golden Rule:** **If the plan shows `loops=` equal to your row count, you're doing the work again and again.**






## 🔄 179. Creating and Refreshing Materialized Views

**What it does:** Saves the weekly report from topic 178 as a **materialized view**, so reading it is instant, and shows how to **refresh** it when the data changes.
**Why it is used:** The expensive query runs **once per refresh**, not once per read.
**When to use it:** Reports read often, changed rarely, where slightly stale data is fine.

**Analogy:** Reprinting the **weekly report** every morning, instead of recalculating it for every reader.

### Create it
```sql
CREATE MATERIALIZED VIEW weekly_activity AS
WITH bounds AS (
  SELECT date_trunc('week', MIN(created_at))::date AS first_week,
         date_trunc('week', MAX(created_at))::date AS last_week
  FROM posts
),
weeks AS (
  SELECT generate_series(first_week, last_week, interval '1 week')::date AS week_start
  FROM bounds
)
SELECT
  w.week_start,
  (SELECT COUNT(*) FROM posts p    WHERE date_trunc('week', p.created_at)::date = w.week_start) AS posts,
  (SELECT COUNT(*) FROM comments c WHERE date_trunc('week', c.created_at)::date = w.week_start) AS comments,
  (SELECT COUNT(*) FROM likes l    WHERE date_trunc('week', l.created_at)::date = w.week_start) AS likes
FROM weeks AS w;
```
**Output:**
```
SELECT 5
```
```sql
SELECT * FROM weekly_activity ORDER BY week_start;
```
**Output:** the same 5 rows as topic 178, now read from **stored data**.

### It goes stale, then you refresh
```sql
BEGIN;

INSERT INTO posts (url, user_id, created_at)
VALUES ('http://temp.jpg', 1, '2026-10-20 10:00+00');

SELECT posts AS saved_copy FROM weekly_activity WHERE week_start = '2026-10-19';

REFRESH MATERIALIZED VIEW weekly_activity;

SELECT posts AS after_refresh FROM weekly_activity WHERE week_start = '2026-10-19';

ROLLBACK;
```
**Output:**
```
BEGIN
INSERT 0 1
 saved_copy
------------
          0
(1 row)

REFRESH MATERIALIZED VIEW
 after_refresh
---------------
             1
(1 row)

ROLLBACK
```
The saved copy missed the new post until the refresh. `ROLLBACK` undid the test.

### Refresh without blocking readers
A plain `REFRESH` **locks the view** while it rebuilds. `CONCURRENTLY` keeps it readable, but needs a **unique index**:
```sql
CREATE UNIQUE INDEX weekly_activity_week_idx ON weekly_activity (week_start);

REFRESH MATERIALIZED VIEW CONCURRENTLY weekly_activity;
```
**Output:**
```
CREATE INDEX
REFRESH MATERIALIZED VIEW
```

### Cheat sheet
| You want | Write |
|---|---|
| Create and fill | `CREATE MATERIALIZED VIEW name AS SELECT ...;` |
| Create empty, fill later | `... WITH NO DATA;` then refresh |
| Refresh (locks reads) | `REFRESH MATERIALIZED VIEW name;` |
| Refresh (readers keep working) | `REFRESH MATERIALIZED VIEW CONCURRENTLY name;` |
| Index it | `CREATE INDEX ... ON name (col);` |
| Remove it | `DROP MATERIALIZED VIEW name;` |

### Who refreshes it?
PostgreSQL **doesn't refresh automatically**. Common choices: a scheduled job (the `pg_cron` extension or your hosting's cron), or a call from your app after big changes. In Prisma, query it with `$queryRaw`, because the schema file doesn't model materialized views.

### Clean up
```sql
DROP MATERIALIZED VIEW weekly_activity;
```
**Output:**
```
DROP MATERIALIZED VIEW
```
To get the original seed data back, re-run `seed.sql` (topic 135).

> ⚠️ **Warning:** **The data is only as fresh as the last refresh.** Show "last updated" times to users if it matters.

> ⚠️ **Warning:** `CONCURRENTLY` needs a unique index on plain columns, and the view must already be **populated**.

> ⚠️ **Warning:** A refresh re-runs the whole query. Schedule it for quiet times on big tables.

> 🏆 **Golden Rule:** **Create it once, index it, and refresh on a schedule.** Use `CONCURRENTLY` when people are reading it.