## 🏆 170. Most Popular Users

**What it does:** Sets up a realistic problem: find the **most popular users**, where popularity means **how often a user is tagged**. The tags live in **two separate tables**, so no single `SELECT` can rank them yet.
**Why it is used:** Real data is often split across tables (old designs, imports, different features). Combining it is a skill you'll need again and again.
**When to use it:** Try the tasks yourself first. The solution is in topic 166.

**Analogy:** Two **score sheets** from two different referees. To crown the top player, you must **combine** the sheets before you rank anyone.

### Recreate the two-table design (practice only)
The final schema uses one `tags` table. Here we rebuild the earlier design (topic 120), just for practice:
```sql
\c social_app

DROP TABLE IF EXISTS photo_tags, caption_tags;

CREATE TABLE photo_tags (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  UNIQUE (post_id, user_id)
);

CREATE TABLE caption_tags (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (post_id, user_id)
);

INSERT INTO photo_tags (post_id, user_id, x, y) VALUES
  (1, 2, 120, 80), (1, 3, 300, 150), (4, 2, 50, 60),
  (4, 5, 200, 90), (5, 2, 10, 10),  (7, 3, 90, 40);

INSERT INTO caption_tags (post_id, user_id) VALUES
  (1, 2), (1, 4), (4, 3), (6, 2), (8, 5), (8, 3);
```
**Output:**
```
You are now connected to database "social_app" as user "postgres".
DROP TABLE
CREATE TABLE
CREATE TABLE
INSERT 0 6
INSERT 0 6
```
(You may see `NOTICE ... does not exist, skipping` lines on the first run.)

### What's in them
```sql
SELECT post_id, user_id FROM photo_tags ORDER BY id;
SELECT post_id, user_id FROM caption_tags ORDER BY id;
```
| `photo_tags` (post, user) | `caption_tags` (post, user) |
|---|---|
| (1, 2) (1, 3) (4, 2) (4, 5) (5, 2) (7, 3) | (1, 2) (1, 4) (4, 3) (6, 2) (8, 5) (8, 3) |

Both tables have 6 rows, so **12 tags** in total.

### The question
> **Who are the 3 most popular users?** A user's popularity is the **total number of times they were tagged**, in photos **and** in captions.

### Your tasks
**Task 1.** Count how many times each user was tagged in `photo_tags`.

**Expected output:**
```
 username | times_tagged
----------+--------------
 pferrer  |            3
 si93onis |            2
 alyson14 |            1
(3 rows)
```
**Task 2.** The same for `caption_tags`.

**Expected output (ties may sort differently):**
```
 username  | times_tagged
-----------+--------------
 pferrer   |            2
 si93onis  |            2
 99stroman |            1
 alyson14  |            1
(4 rows)
```
**Task 3.** The real question: the **top 3** users by **combined** tags.

**Expected output:**
```
 username | times_tagged
----------+--------------
 pferrer  |            5
 si93onis |            4
 alyson14 |            2
(3 rows)
```

### Hints
| Task | Hint |
|---|---|
| 1 and 2 | A join to `users`, then `GROUP BY` and `COUNT` (topics 52 and 55) |
| 3 | Don't count each table separately and add the answers by hand. **Stack the two lists first**, then count (topic 62) |
| 3 | Think about whether you want `UNION` or `UNION ALL` |

### Why it's tricky
| Idea | Problem |
|---|---|
| `JOIN` the two tag tables | A user in both tables multiplies rows, and a user in only one table disappears (topics 42 and 71) |
| Two separate counts | You get two result sets that SQL can't rank together |
| Count each side, then add | Works, but clumsy (the solution shows a cleaner way) |

> ⚠️ **Warning:** Check Task 3 against a total: the combined counts across **all** users must add up to **12**.

> ⚠️ **Warning:** A user can be tagged in **both** tables for the same post (post 1, user 2). Decide whether that counts as one tag or two. We'll count it as **two** (each tag is an event), and show the alternative in topic 166.

> 🏆 **Golden Rule:** **Combine first, count second.** When data is split across tables with the same shape, stack it into one list, then summarize.





## 🧩 171. A Possible Solution for Merging Tables

**What it does:** Solves topic 165 by **stacking** both tag tables into one list with `UNION ALL`, then joining and counting. It also shows the classic `UNION` mistake that silently gives the wrong answer.
**Why it is used:** "Stack, then summarize" is the standard way to analyze data that's split across tables of the same shape.
**When to use it:** Any time two tables hold the same kind of row, and you need totals across both.

**Analogy:** Pouring two **bags of coins** into one tray before you count them, and not throwing away any coin that looks like another.

### Tasks 1 and 2: one table at a time
```sql
SELECT u.username, COUNT(*) AS times_tagged
FROM photo_tags AS t
JOIN users AS u ON u.id = t.user_id
GROUP BY u.id
ORDER BY times_tagged DESC, u.username;
```
**Output:**
```
 username | times_tagged
----------+--------------
 pferrer  |            3
 si93onis |            2
 alyson14 |            1
(3 rows)
```
Swap `photo_tags` for `caption_tags` to get Task 2. These are plain `GROUP BY` queries (topic 52).

### Task 3: stack, then count
```sql
SELECT u.username, COUNT(*) AS times_tagged
FROM (
  SELECT user_id FROM photo_tags
  UNION ALL
  SELECT user_id FROM caption_tags
) AS t
JOIN users AS u ON u.id = t.user_id
GROUP BY u.id
ORDER BY times_tagged DESC, u.username
LIMIT 3;
```
**Output:**
```
 username | times_tagged
----------+--------------
 pferrer  |            5
 si93onis |            4
 alyson14 |            2
(3 rows)
```
**What happens, step by step:**

| Step | Result |
|---|---|
| 1. `UNION ALL` | One list of **12** `user_id`s |
| 2. `JOIN users` | Attach each tag's username |
| 3. `GROUP BY` and `COUNT(*)` | One row per user, with a count |
| 4. `ORDER BY ... LIMIT 3` | The top three (topics 59 and 61) |

### The same query as a CTE (topic 162)
```sql
WITH all_tags AS (
  SELECT user_id FROM photo_tags
  UNION ALL
  SELECT user_id FROM caption_tags
)
SELECT u.username, COUNT(*) AS times_tagged
FROM all_tags AS t
JOIN users AS u ON u.id = t.user_id
GROUP BY u.id
ORDER BY times_tagged DESC, u.username
LIMIT 3;
```
The same output, but it reads top to bottom.

### The mistake: `UNION` instead of `UNION ALL`
```sql
SELECT COUNT(*) AS with_union_all FROM (
  SELECT user_id FROM photo_tags
  UNION ALL
  SELECT user_id FROM caption_tags
) AS t;

SELECT COUNT(*) AS with_union FROM (
  SELECT user_id FROM photo_tags
  UNION
  SELECT user_id FROM caption_tags
) AS t;
```
**Output:**
```
 with_union_all
----------------
             12
(1 row)

 with_union
------------
          4
(1 row)
```
`UNION` removes duplicates (topic 62), so it collapsed the 12 tags into the **4 different users**. Every user would then count as `1`. **For counting, you almost always want `UNION ALL`.**

### Add a `type` column, to see where tags came from
```sql
SELECT
  u.username,
  COUNT(*) FILTER (WHERE t.tag_type = 'photo') AS photo,
  COUNT(*) FILTER (WHERE t.tag_type = 'caption') AS caption,
  COUNT(*) AS total
FROM (
  SELECT user_id, 'photo' AS tag_type FROM photo_tags
  UNION ALL
  SELECT user_id, 'caption' FROM caption_tags
) AS t
JOIN users AS u ON u.id = t.user_id
GROUP BY u.id
ORDER BY total DESC, u.username;
```
**Output:**
```
 username  | photo | caption | total
-----------+-------+---------+-------
 pferrer   |     3 |       2 |     5
 si93onis  |     2 |       2 |     4
 alyson14  |     1 |       1 |     2
 99stroman |     0 |       1 |     1
(4 rows)
```
The label column (`photo` or `caption`) is what lets one stacked list stay informative.

### Variation: count each **post** once
If being tagged twice on the same post should count as one, count distinct posts:
```sql
SELECT u.username, COUNT(DISTINCT t.post_id) AS posts_tagged_in
FROM (
  SELECT user_id, post_id FROM photo_tags
  UNION ALL
  SELECT user_id, post_id FROM caption_tags
) AS t
JOIN users AS u ON u.id = t.user_id
GROUP BY u.id
ORDER BY posts_tagged_in DESC, u.username;
```
**Output (ties may sort differently):**
```
 username  | posts_tagged_in
-----------+-----------------
 pferrer   |               4
 si93onis  |               4
 alyson14  |               2
 99stroman |               1
(4 rows)
```
pferrer drops from 5 to 4, because post 1 is now counted once.

### Include users with zero tags
Start from `users` and use a `LEFT JOIN` to the stacked list, then `COUNT` a column from it (topic 53):
```sql
SELECT u.username, COUNT(t.user_id) AS times_tagged
FROM users AS u
LEFT JOIN (
  SELECT user_id FROM photo_tags
  UNION ALL
  SELECT user_id FROM caption_tags
) AS t ON t.user_id = u.id
GROUP BY u.id
ORDER BY times_tagged DESC, u.username
LIMIT 5;
```
**Output:**
```
 username  | times_tagged
-----------+--------------
 pferrer   |            5
 si93onis  |            4
 alyson14  |            2
 99stroman |            1
 gwen20    |            0
(5 rows)
```

### The drawback
Every question about "all tags" repeats the same `UNION ALL` block. Topic 167 names it once, so you never type it again.

> ⚠️ **Warning:** **Use `UNION ALL` for counting.** `UNION` quietly throws away repeated rows and gives wrong totals.

> ⚠️ **Warning:** Both halves of a `UNION ALL` need the **same number of columns** with compatible types, matched by **position** (topic 63).

> ⚠️ **Warning:** The tie order in these outputs depends on your collation. Add another `ORDER BY` column if you need a fixed order.

> 🏆 **Golden Rule:** **Stack with `UNION ALL`, label with a constant column, then group.** That's the pattern for any "total across several tables" question.







## 🪟 172. Creating a View

**What it does:** A **view** is a **saved query with a name**. After `CREATE VIEW`, you can `SELECT` from it exactly as if it were a table, and the saved query runs each time.
**Why it is used:** The merge from topic 166 is long. A view lets you write it **once** and use a short name everywhere.
**When to use it:** Any query you rewrite often, or any time you want to give other people a simple name for something complicated.

**Analogy:** A **bookmark** for a search. The bookmark doesn't hold any pages, it just remembers **where to look**, and shows the current results every time you click.

### Create the view
```sql
CREATE VIEW all_tags AS
SELECT id, created_at, post_id, user_id, 'photo' AS tag_type
FROM photo_tags
UNION ALL
SELECT id, created_at, post_id, user_id, 'caption'
FROM caption_tags;
```
**Output:**
```
CREATE VIEW
```
| Part | Meaning |
|---|---|
| `CREATE VIEW all_tags` | Creates a view with this name |
| `AS` | Followed by the query to save |
| The query | Any `SELECT` (here, a `UNION ALL`) |
| Column names | Come from the **first** `SELECT`, as in a `UNION` (topic 63) |

### Use it like a table
```sql
SELECT id, post_id, user_id, tag_type FROM all_tags ORDER BY tag_type, id LIMIT 4;
```
**Output:**
```
 id | post_id | user_id | tag_type
----+---------+---------+----------
  1 |       1 |       2 | caption
  2 |       1 |       4 | caption
  3 |       4 |       3 | caption
  4 |       6 |       2 | caption
(4 rows)
```
**The most popular users, now short:**
```sql
SELECT u.username, COUNT(*) AS times_tagged
FROM all_tags AS t
JOIN users AS u ON u.id = t.user_id
GROUP BY u.id
ORDER BY times_tagged DESC, u.username
LIMIT 3;
```
**Output:**
```
 username | times_tagged
----------+--------------
 pferrer  |            5
 si93onis |            4
 alyson14 |            2
(3 rows)
```
The same answer as topic 166, with no `UNION ALL` in sight.

### A view on top of a view
```sql
CREATE VIEW popular_users AS
SELECT u.id, u.username, COUNT(t.id) AS times_tagged
FROM users AS u
LEFT JOIN all_tags AS t ON t.user_id = u.id
GROUP BY u.id;

SELECT username, times_tagged
FROM popular_users
ORDER BY times_tagged DESC, username
LIMIT 5;
```
**Output:**
```
CREATE VIEW
 username  | times_tagged
-----------+--------------
 pferrer   |            5
 si93onis  |            4
 alyson14  |            2
 99stroman |            1
 gwen20    |            0
(5 rows)
```

### A view always shows the **current** data
It stores no rows, only the query:
```sql
BEGIN;

INSERT INTO caption_tags (post_id, user_id) VALUES (9, 4);
SELECT COUNT(*) AS tags_now FROM all_tags;

ROLLBACK;

SELECT COUNT(*) AS tags_after FROM all_tags;
```
**Output:**
```
BEGIN
INSERT 0 1
 tags_now
----------
       13
(1 row)

ROLLBACK
 tags_after
------------
         12
(1 row)
```

### Look at your views
```sql
\dv
```
**Output:**
```
             List of relations
 Schema |     Name      | Type |  Owner
--------+---------------+------+----------
 public | all_tags      | view | postgres
 public | popular_users | view | postgres
(2 rows)
```
**Show the saved query:**
```sql
SELECT pg_get_viewdef('all_tags'::regclass, true);
```
This prints the `SELECT` that the view will run. In `psql`, `\d+ all_tags` also shows it.

### Heads-up: the `id` column isn't unique here
`photo_tags` and `caption_tags` each count ids from 1, so **both** tables have an `id` of 1. In `all_tags`, identify a row by `(tag_type, id)`, not by `id` alone.

> ⚠️ **Warning:** **A view stores no data.** It runs its query every time, so it's exactly as fast (or slow) as that query (topic 168).

> ⚠️ **Warning:** `SELECT *` inside a view is **expanded when you create it**. Columns added to the table later don't appear in the view. List the columns you want.

> ⚠️ **Warning:** `ORDER BY` inside a view doesn't guarantee the order of the final result. Sort in the query that **uses** the view.

> 🏆 **Golden Rule:** **A view is a name for a query.** Create one when you're tired of typing the same `SELECT`, and put the complicated part inside it.






## 🤔 173. When to Use a View

**What it does:** Explains when a view is the right tool, when it isn't, and how it compares with a **materialized view**, which **does** store its results.
**Why it is used:** A view feels like a free speed-up, but it isn't one. Knowing what it really does keeps you from using it for the wrong job.
**When to use it:** When deciding between a view, a CTE, a subquery, a temporary table, and a materialized view.

**Analogy:** A view is a **window**: you see what's currently behind it. A materialized view is a **photograph**: fast to look at, but it shows the scene as it was when the photo was taken.

### Good reasons to use a view
| Reason | Example |
|---|---|
| **Reuse** a long query | The merge from topic 166 |
| **Hide complexity** | Developers query `all_tags` without knowing it's two tables |
| **Hide columns** (a form of access control) | Expose a user list **without emails** |
| **Keep an old name working** after a redesign | The old `tags` name still works, even though the data moved |
| **Give business names** to calculations | `popular_users` |

### Example: show only safe columns
```sql
CREATE VIEW public_users AS
SELECT id, username, display_name, bio
FROM users
WHERE status = 'active' AND NOT is_private;

SELECT id, username FROM public_users ORDER BY id LIMIT 3;
```
**Output:**
```
CREATE VIEW
 id | username
----+-----------
  1 | monahan93
  2 | pferrer
  3 | si93onis
(3 rows)
```
`email` and `phone` aren't in the view, and private or suspended accounts are filtered out. You can then give a database role access to **the view only**:
```sql
-- Shape only: needs a role to exist first
GRANT SELECT ON public_users TO app_reader;
```
Since PostgreSQL 15, `CREATE VIEW ... WITH (security_invoker = true)` makes the view check the **caller's** permissions on the underlying tables. By default the view runs with its **owner's** permissions, so check the docs for your version before relying on a view for security.

### A view is **not** faster
```sql
EXPLAIN SELECT * FROM all_tags WHERE user_id = 2;
```
**Output (shape, the costs will differ):**
```
 Append  (cost=0.00..... rows=... width=...)
   ->  Seq Scan on photo_tags  (cost=...)
         Filter: (user_id = 2)
   ->  Seq Scan on caption_tags  (cost=...)
         Filter: (user_id = 2)
```
The view **vanished** from the plan. Postgres rewrote the query to use the real tables (topic 153). A view saves you **typing**, not time.

### A view with a `UNION` can't be written to
```sql
INSERT INTO all_tags (post_id, user_id, tag_type) VALUES (9, 4, 'caption');
```
**Output:**
```
ERROR:  cannot insert into view "all_tags"
DETAIL:  Views containing UNION, INTERSECT, or EXCEPT are not automatically updatable.
HINT:  To enable inserting into the view, provide an INSTEAD OF INSERT trigger or an unconditional ON INSERT DO INSTEAD rule.
```
Simple views (one table, no aggregates, no `DISTINCT`, no `UNION`) can be updated automatically. Everything else is **read-only** unless you add a trigger.

### Materialized views: store the result
```sql
CREATE MATERIALIZED VIEW tag_counts AS
SELECT user_id, COUNT(*) AS times_tagged
FROM all_tags
GROUP BY user_id;
```
**Output:**
```
SELECT 4
```
It ran the query **once** and **saved the rows**. Now watch it go stale:
```sql
BEGIN;

INSERT INTO caption_tags (post_id, user_id) VALUES (9, 4);

SELECT
  (SELECT COUNT(*) FROM all_tags WHERE user_id = 4) AS live_view,
  (SELECT times_tagged FROM tag_counts WHERE user_id = 4) AS saved_copy;

REFRESH MATERIALIZED VIEW tag_counts;

SELECT
  (SELECT COUNT(*) FROM all_tags WHERE user_id = 4) AS live_view,
  (SELECT times_tagged FROM tag_counts WHERE user_id = 4) AS saved_copy;

ROLLBACK;
```
**Output:**
```
BEGIN
INSERT 0 1
 live_view | saved_copy
-----------+------------
         2 |          1
(1 row)

REFRESH MATERIALIZED VIEW
 live_view | saved_copy
-----------+------------
         2 |          2
(1 row)

ROLLBACK
```
The saved copy was **stale** until the `REFRESH`. (The `ROLLBACK` undid the test row and the refresh.)

### View, materialized view, or something else?
| | **View** | **Materialized view** | **CTE** | **Temp table** |
|---|---|---|---|---|
| **Stores rows** | ❌ | ✅ | ❌ | ✅ |
| **Always current** | ✅ | ❌ (until refreshed) | ✅ | ❌ |
| **Can be indexed** | ❌ | ✅ | ❌ | ✅ |
| **Lasts** | Until dropped | Until dropped | One statement | Your session |
| **Best for** | Reuse and hiding detail | **Slow** summaries read often | Readable multi-step queries | A big intermediate result for one session |

### When **not** to use a view
| Situation | Better choice |
|---|---|
| You expect it to make a slow query faster | Look at the plan, add an index, or use a materialized view |
| A one-off query used once | A CTE or a subquery |
| Deeply stacked views | Flatten them, because each layer hides cost |
| You need to write rows through a complicated view | Write to the real tables |

> ⚠️ **Warning:** **Views hide cost.** `SELECT * FROM popular_users` looks simple, but it runs joins, a union, and a group-by every time.

> ⚠️ **Warning:** A materialized view is **stale** between refreshes. `REFRESH MATERIALIZED VIEW` locks reads while it runs, so use `REFRESH MATERIALIZED VIEW CONCURRENTLY` (which needs a unique index on the view) for busy tables.

> ⚠️ **Warning:** Don't rely on a view alone to keep secrets safe, without checking who owns it and which permissions it uses.

> 🏆 **Golden Rule:** **Use a view to name and simplify a query, not to speed it up.** If you need speed from stored results, use a materialized view, and accept that it can be stale.







## 🛠️ 174. Deleting and Changing Views

**What it does:** Shows how to **drop** a view, **replace** its definition, **rename** it or its columns, and what happens when other objects (or underlying tables) depend on it.
**Why it is used:** Requirements change. You'll need to add a column, fix the query, or remove a view without breaking everything built on it.
**When to use it:** Whenever a view needs maintenance.

**Analogy:** Changing a **bookmark**. You can edit where it points, add a label, or delete it, but if another bookmark folder links to it, you must handle that first.

### Drop a view
```sql
DROP VIEW public_users;
```
**Output:**
```
DROP VIEW
```
The underlying tables are untouched. Only the saved query is gone. Avoid an error when it might not exist:
```sql
DROP VIEW IF EXISTS public_users;
```
**Output:**
```
NOTICE:  view "public_users" does not exist, skipping
DROP VIEW
```
Materialized views have their own command:
```sql
DROP MATERIALIZED VIEW tag_counts;
```
**Output:**
```
DROP MATERIALIZED VIEW
```

### Dependencies: you can't drop what others use
`popular_users` is built on `all_tags` (topic 167):
```sql
DROP VIEW all_tags;
```
**Output:**
```
ERROR:  cannot drop view all_tags because other objects depend on it
DETAIL:  view popular_users depends on view all_tags
HINT:  Use DROP ... CASCADE to drop the dependent objects too.
```
| Choice | Command |
|---|---|
| **Safe:** drop the dependent first | `DROP VIEW popular_users;` then `DROP VIEW all_tags;` |
| **Fast, careful:** drop everything that depends on it | `DROP VIEW all_tags CASCADE;` |

`CASCADE` drops `popular_users` too, **without asking**.

### Change a view: `CREATE OR REPLACE VIEW`
**Adding a column at the end works:**
```sql
CREATE OR REPLACE VIEW all_tags AS
SELECT id, created_at, post_id, user_id, 'photo' AS tag_type, x, y
FROM photo_tags
UNION ALL
SELECT id, created_at, post_id, user_id, 'caption', NULL::integer, NULL::integer
FROM caption_tags;
```
**Output:**
```
CREATE VIEW
```
`popular_users` kept working, because it only uses columns that still exist.

**Removing or reordering columns doesn't:**
```sql
CREATE OR REPLACE VIEW all_tags AS
SELECT id, post_id, user_id FROM photo_tags
UNION ALL
SELECT id, post_id, user_id FROM caption_tags;
```
**Output:**
```
ERROR:  cannot drop columns from view
```
| Allowed with `CREATE OR REPLACE` | Not allowed |
|---|---|
| Change the query (same columns) | Remove a column |
| **Add** columns **at the end** | Rename or reorder existing columns |
| | Change a column's type |

**To make those changes**, drop and recreate. Do it in a transaction so nothing is ever missing:
```sql
BEGIN;
DROP VIEW popular_users;
DROP VIEW all_tags;
-- CREATE VIEW all_tags AS ...  (the new definition)
-- CREATE VIEW popular_users AS ...
COMMIT;
```

### Rename a view, or one of its columns
```sql
ALTER VIEW popular_users RENAME TO user_popularity;
ALTER VIEW user_popularity RENAME TO popular_users;
```
**Output:**
```
ALTER VIEW
ALTER VIEW
```
```sql
ALTER VIEW all_tags RENAME COLUMN tag_type TO kind;
ALTER VIEW all_tags RENAME COLUMN kind TO tag_type;
```
**Output:**
```
ALTER VIEW
ALTER VIEW
```
(We renamed it back so later examples still work.) Other `ALTER VIEW` options include `OWNER TO` and `SET SCHEMA`.

### Changing the **tables** underneath a view
```sql
ALTER TABLE photo_tags DROP COLUMN x;
```
**Output:**
```
ERROR:  cannot drop column x of table photo_tags because other objects depend on it
DETAIL:  view all_tags depends on column x of table photo_tags
HINT:  Use DROP ... CASCADE to drop the dependent objects too.
```
Postgres protects the view. The same goes for changing the **type** of a column the view uses. Fix it by changing the **view first** (drop or replace it), then the table.

Renaming a table column is safe: the view follows the new name automatically.

### Finding what depends on what
```sql
\d+ all_tags
```
shows the view's saved query. To list the views that reference a table, check the dependency catalogs, or search your `schema.sql` files in Git.

### Clean up this whole section
Drop in **reverse dependency order**, then the practice tables:
```sql
DROP VIEW IF EXISTS popular_users;
DROP VIEW IF EXISTS all_tags;
DROP TABLE IF EXISTS photo_tags, caption_tags;
```
**Output:**
```
DROP VIEW
DROP VIEW
DROP TABLE
```
(A `NOTICE` appears for anything that didn't exist.) The `tag_counts` and `public_users` objects were already dropped above. Your real `tags` table is untouched.

### Quick reference
| You want to | Use |
|---|---|
| Remove a view | `DROP VIEW name;` |
| Remove it even if it might not exist | `DROP VIEW IF EXISTS name;` |
| Remove a view **and** whatever depends on it | `DROP VIEW name CASCADE;` |
| Change the query, add columns at the end | `CREATE OR REPLACE VIEW` |
| Remove, reorder, or retype columns | Drop and recreate, inside a transaction |
| Rename | `ALTER VIEW ... RENAME TO / RENAME COLUMN` |
| Refresh stored results | `REFRESH MATERIALIZED VIEW name;` |

> ⚠️ **Warning:** **`DROP ... CASCADE` drops dependent objects silently.** Read the `DETAIL` list from the plain `DROP` first, then decide.

> ⚠️ **Warning:** Anything outside the database can depend on a view too: reports, dashboards, and your app's queries. Search your code before dropping or renaming a view.

> ⚠️ **Warning:** Keep your view definitions in `schema.sql` in Git (topics 107 and 136), so a rebuilt database gets them back.

> 🏆 **Golden Rule:** **Change a view by replacing it when you only add columns, and by dropping and recreating it when you don't.** Drop in dependency order, and never reach for `CASCADE` without reading what it will remove.