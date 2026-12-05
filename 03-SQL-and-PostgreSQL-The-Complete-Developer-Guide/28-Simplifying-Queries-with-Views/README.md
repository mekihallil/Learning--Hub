## 🏆 165. Most Popular Users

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





## 🧩 166. A Possible Solution for Merging Tables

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







## 🪟 167. Creating a View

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