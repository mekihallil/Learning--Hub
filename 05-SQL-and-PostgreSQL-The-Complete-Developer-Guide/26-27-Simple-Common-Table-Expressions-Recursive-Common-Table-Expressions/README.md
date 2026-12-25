## 🧾 162. Common Table Expressions

**What it does:** A **common table expression (CTE)** gives a query a **name** so you can use it like a table in the main query. You write it with `WITH name AS ( ... )` **above** the main `SELECT`.
**Why it is used:** Nested subqueries (topics 69 and 71) get hard to read, because you have to read them **inside out**. A CTE lets you read the query **top to bottom**, one named step at a time.
**When to use it:** Multi-step questions: "first find X, then use X to find Y."

**Analogy:** A recipe with **prep steps**. "Dice the onions (step 1). Brown them (step 2). Now make the sauce." Each step has a name, and the final dish refers to them.

### The problem: popular posts and who wrote them
A post is "popular" if it has **3 or more likes**. With a subquery in `FROM`:
```sql
SELECT p.id, p.caption, u.username, pl.likes
FROM (
  SELECT post_id, COUNT(*) AS likes
  FROM likes
  WHERE post_id IS NOT NULL
  GROUP BY post_id
  HAVING COUNT(*) >= 3
) AS pl
JOIN posts AS p ON p.id = pl.post_id
JOIN users AS u ON u.id = p.user_id
ORDER BY pl.likes DESC, p.id;
```
**Output:**
```
 id |         caption          | username  | likes
----+--------------------------+-----------+-------
  1 | Sunrise #sunrise #travel | monahan93 |     5
  4 | Beach day                | alyson14  |     5
(2 rows)
```
It works, but the real question ("who wrote the popular posts?") is buried **below** the subquery.

### The same query with a CTE
```sql
WITH popular_posts AS (
  SELECT post_id, COUNT(*) AS likes
  FROM likes
  WHERE post_id IS NOT NULL
  GROUP BY post_id
  HAVING COUNT(*) >= 3
)
SELECT p.id, p.caption, u.username, pp.likes
FROM popular_posts AS pp
JOIN posts AS p ON p.id = pp.post_id
JOIN users AS u ON u.id = p.user_id
ORDER BY pp.likes DESC, p.id;
```
**Output:** the same two rows.

**Read it top to bottom:**
```
WITH popular_posts AS ( ... )   ← step 1: find the popular posts, and name the result
SELECT ... FROM popular_posts   ← step 2: use that name like a table
```

### The syntax
```sql
WITH name AS (
  a SELECT query
)
main query that uses name;
```
| Part | Meaning |
|---|---|
| `WITH` | Starts the definition. It comes **first**, before the main query |
| `name` | Your choice. It acts like a table name inside this one statement |
| `AS ( ... )` | The query whose result gets the name |
| Main query | `SELECT`, `INSERT`, `UPDATE`, or `DELETE` that uses `name` |

### Name the columns yourself
```sql
WITH popular (post_id, likes) AS (
  SELECT post_id, COUNT(*)
  FROM likes
  WHERE post_id IS NOT NULL
  GROUP BY post_id
  HAVING COUNT(*) >= 3
)
SELECT * FROM popular ORDER BY post_id;
```
**Output:**
```
 post_id | likes
---------+-------
       1 |     5
       4 |     5
(2 rows)
```
The column list after the name replaces the aliases inside the query.

### Several CTEs in a row
Separate them with **commas**, and write `WITH` only once. This is the "aggregate each side first" pattern from topic 71, now readable:
```sql
WITH
  posts_per_user AS (
    SELECT user_id, COUNT(*) AS posts FROM posts GROUP BY user_id
  ),
  likes_given AS (
    SELECT user_id, COUNT(*) AS likes FROM likes GROUP BY user_id
  )
SELECT
  u.username,
  COALESCE(pp.posts, 0) AS posts,
  COALESCE(lg.likes, 0) AS likes_given
FROM users AS u
LEFT JOIN posts_per_user AS pp ON pp.user_id = u.id
LEFT JOIN likes_given AS lg ON lg.user_id = u.id
ORDER BY u.id;
```
**Output:**
```
  username  | posts | likes_given
------------+-------+-------------
 monahan93  |     2 |           2
 pferrer    |     2 |           1
 si93onis   |     0 |           2
 99stroman  |     0 |           1
 alyson14   |     3 |           3
 gwen20     |     1 |           3
 rosalia64  |     2 |           2
 joany77    |     1 |           1
 kyle_h     |     0 |           1
 mara_t     |     1 |           1
(10 rows)
```
Each CTE has **one row per user**, so joining them can't multiply rows. A **later** CTE can also use an **earlier** one in the same `WITH`.

### A CTE only exists inside its own statement
```sql
SELECT * FROM popular_posts;
```
**Output:**
```
ERROR:  relation "popular_posts" does not exist
LINE 1: SELECT * FROM popular_posts;
                      ^
```
The name disappears when the statement ends, so nothing is saved in the database.

### Subquery vs CTE
| | Subquery in `FROM` | CTE |
|---|---|---|
| **Reading order** | Inside out | **Top to bottom** |
| **Naming** | An alias at the end | A name at the start |
| **Use the same result twice** | Write it twice | **Name once, use many times** (topic 163) |
| **Result** | The same | The same |

> ⚠️ **Warning:** A CTE is **not** stored anywhere. Run the statement again and the work is done again.

> ⚠️ **Warning:** `WITH` goes at the **start** of a statement. Writing it in the middle is a syntax error.

> ⚠️ **Warning:** A CTE name that matches a real table **hides** that table inside the statement. Choose names like `popular_posts`, not `posts`.

> 🏆 **Golden Rule:** **Give each step a name and read the query top to bottom.** If you find yourself reading a query inside out, rewrite it with a CTE.





## ⚡ 163. A Quick Solution

**What it does:** Solves two questions that are **awkward with subqueries** and easy with a CTE, because each needs the **same intermediate result more than once**.
**Why it is used:** With subqueries you copy the same block of SQL into several places. A CTE defines it **once**, so you can't make a typo in one copy.
**When to use it:** "Compare each row with the average," "find the maximum, then everything equal to it," and similar two-pass questions.

**Analogy:** Instead of **photocopying a recipe** three times and risking different edits, you keep **one card** and say "see card A" each time.

### Question 1: who received more likes than the average user?
"Likes received" means likes on a user's posts, and the average is taken over **all** users. Users with no likes count as `0`.

**With subqueries, the calculation is written twice:**
```sql
SELECT username, likes_received
FROM (
  SELECT u.id, u.username, COUNT(l.id) AS likes_received
  FROM users AS u
  LEFT JOIN posts AS p ON p.user_id = u.id
  LEFT JOIN likes AS l ON l.post_id = p.id
  GROUP BY u.id
) AS received
WHERE likes_received > (
  SELECT AVG(likes_received)
  FROM (
    SELECT COUNT(l.id) AS likes_received
    FROM users AS u
    LEFT JOIN posts AS p ON p.user_id = u.id
    LEFT JOIN likes AS l ON l.post_id = p.id
    GROUP BY u.id
  ) AS received_again
)
ORDER BY likes_received DESC, username;
```
It works, but the same nine lines appear **twice**, so changing one without the other creates a bug.

**With a CTE, once:**
```sql
WITH received AS (
  SELECT u.id, u.username, COUNT(l.id) AS likes_received
  FROM users AS u
  LEFT JOIN posts AS p ON p.user_id = u.id
  LEFT JOIN likes AS l ON l.post_id = p.id
  GROUP BY u.id
)
SELECT username, likes_received
FROM received
WHERE likes_received > (SELECT AVG(likes_received) FROM received)
ORDER BY likes_received DESC, username;
```
**Output (both versions):**
```
 username  | likes_received
-----------+----------------
 alyson14  |              6
 monahan93 |              6
 pferrer   |              2
(3 rows)
```
The 10 users received 14 likes in total, so the average is **1.4**, and only three users are above it.

**Check the average itself:**
```sql
WITH received AS (
  SELECT u.id, COUNT(l.id) AS likes_received
  FROM users AS u
  LEFT JOIN posts AS p ON p.user_id = u.id
  LEFT JOIN likes AS l ON l.post_id = p.id
  GROUP BY u.id
)
SELECT ROUND(AVG(likes_received), 2) AS average FROM received;
```
**Output:**
```
 average
---------
    1.40
(1 row)
```

### Question 2: the most-liked post, including ties
```sql
WITH like_counts AS (
  SELECT post_id, COUNT(*) AS likes
  FROM likes
  WHERE post_id IS NOT NULL
  GROUP BY post_id
)
SELECT post_id, likes
FROM like_counts
WHERE likes = (SELECT MAX(likes) FROM like_counts)
ORDER BY post_id;
```
**Output:**
```
 post_id | likes
---------+-------
       1 |     5
       4 |     5
(2 rows)
```
`like_counts` is used **twice**: once for the rows, and once for the `MAX`. Two posts share the top score of 5.

**Why not `ORDER BY likes DESC LIMIT 1`?** It returns one arbitrary winner and hides the tie. Use `LIMIT` when you want a fixed number of rows, and `= MAX(...)` when you want **everything at the top**.

### The pattern
```
WITH step AS ( the expensive or repeated calculation )
SELECT ...
FROM step
WHERE value > (SELECT AVG(value) FROM step)     ← the second use
```

### Quick checks for your answer
| Check | Expected |
|---|---|
| Users above average in Question 1 | The three above |
| Sum of all `likes_received` | 14 (the number of likes on posts) |
| Total rows in `like_counts` | 5 (posts with at least one like) |

> ⚠️ **Warning:** `LEFT JOIN` and `COUNT(l.id)` matter. A plain `JOIN` would drop users with no likes, and **raise** the average above 1.4 (topic 53).

> ⚠️ **Warning:** Comparing with `>` leaves out users **equal** to the average. Decide whether you want `>` or `>=`.

> ⚠️ **Warning:** If a CTE used twice is expensive, Postgres may calculate it **once** and reuse it, but that depends on the version and settings (topic 164).

> 🏆 **Golden Rule:** **If you'd copy a subquery into a second place, make it a CTE.** One definition, several uses, and one place to fix.






## 🧠 164. So What's a CTE

**What it does:** Sums up what a CTE **is**, how it compares with subqueries, views, and temporary tables, what Postgres does with it behind the scenes, and what else it can do (modify data, and recurse).
**Why it is used:** You've now used CTEs for readability and reuse. This topic fixes the **mental model**, so you know when a CTE is the right tool.
**When to use it:** When choosing between a CTE, a subquery, a view, and a temporary table.

**Analogy:** A **scratch note** you write on the margin while solving a problem. It helps you right now, and it's thrown away when you're done.

### What a CTE is, in one sentence
**A named, temporary result that exists only for the one statement that defines it.**

### CTE vs the alternatives
| | **Subquery** | **CTE** | **View** | **Temp table** |
|---|---|---|---|---|
| **Lives** | Inside one query | One statement | In the database, until dropped | Your session |
| **Has a name** | An alias | ✅ | ✅ | ✅ |
| **Reusable in other queries** | ❌ | ❌ | ✅ | ✅ (this session) |
| **Stores data** | ❌ | ❌ | ❌ (it's a saved query) | ✅ |
| **Can be indexed** | ❌ | ❌ | ❌ | ✅ |
| **Good for** | A small one-off piece | **Readable multi-step queries** | A query many people reuse | A big intermediate result you query repeatedly |

### What Postgres does with a CTE
In PostgreSQL 12 and newer, a plain CTE that is read **once** is **inlined** (merged into the main query, like a subquery). One that is read **more than once**, or that is recursive, or has side effects, is usually **calculated once and kept** (**materialized**).

You can control it:
```sql
WITH received AS MATERIALIZED (        -- calculate once, keep the result
  SELECT ...
)
SELECT ... FROM received ...;

WITH received AS NOT MATERIALIZED (    -- merge into the main query
  SELECT ...
)
SELECT ... FROM received ...;
```
| Choice | Good when |
|---|---|
| `MATERIALIZED` | The CTE is expensive and used several times |
| `NOT MATERIALIZED` | You filter the CTE's output, and want Postgres to push the filter **inside** so it can use an index |

Check the effect with `EXPLAIN` (topic 154). A materialized CTE shows as a `CTE Scan`.

> In PostgreSQL 11 and older, every CTE was **always** materialized, which blocked some optimizations. Older advice about CTEs being "slow" comes from then.

### A CTE can change data too
A **data-modifying CTE** runs an `INSERT`, `UPDATE`, or `DELETE` and hands its `RETURNING` rows to the next step:
```sql
BEGIN;

WITH removed AS (
  DELETE FROM likes WHERE user_id = 5 RETURNING id, post_id
)
SELECT COUNT(*) AS removed_likes FROM removed;

ROLLBACK;
```
**Output:**
```
BEGIN
 removed_likes
---------------
             3
(1 row)

ROLLBACK
```
It deleted the three likes by `alyson14` and counted them in one statement. `ROLLBACK` brought them back. Data-modifying CTEs always run, even if the main query doesn't read their result.

### A preview of recursion
`WITH RECURSIVE` lets a CTE refer to **itself**, for tree-shaped data such as nested comments or folder structures:
```sql
WITH RECURSIVE counter(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM counter WHERE n < 5
)
SELECT n FROM counter;
```
**Output:**
```
 n
---
 1
 2
 3
 4
 5
(5 rows)
```
The first `SELECT` is the **starting point**, and the second runs **repeatedly** on the previous round's rows until it returns nothing. It's a topic of its own, and the comment-threads from the Next.js notes are a natural use.

### Rules to remember
| Rule | Detail |
|---|---|
| `WITH` comes **first** | Before the main statement |
| Several CTEs | One `WITH`, separated by commas |
| A CTE can use an **earlier** CTE | Not a later one (except in `WITH RECURSIVE`, which has its own rules) |
| It only exists for **one statement** | Nothing is saved |
| It **hides** a real table with the same name | Pick distinctive names |
| `ORDER BY` inside a CTE | Doesn't guarantee the final order. Sort in the **main** query |

### Choosing
| Situation | Use |
|---|---|
| A small, one-off filter or lookup | A subquery |
| A multi-step query that must be readable | **A CTE** |
| The same calculation used twice in one statement | **A CTE** |
| A query many other queries or people reuse | A view |
| A big intermediate result you query many times, or want to index | A temporary table |

> ⚠️ **Warning:** **A CTE isn't automatically faster.** It's mainly for readability. If a query is slow, read the plan instead of assuming the CTE helps or hurts.

> ⚠️ **Warning:** `MATERIALIZED` and `NOT MATERIALIZED` need PostgreSQL 12 or newer. On older versions, expect every CTE to be materialized.

> ⚠️ **Warning:** A recursive CTE with no stopping condition runs **forever**. Always include a `WHERE` that ends it, as `n < 5` does above.

> ⚠️ **Warning:** Data-modifying CTEs change real data. Test them inside `BEGIN` and `ROLLBACK`, just as in topics 18 and 19.

> 🏆 **Golden Rule:** **A CTE is a named step inside one statement.** Use it to make a complicated query read top to bottom, and reach for a view or a temporary table when the result has to outlive the statement.





## 🔁 165. Recursive CTE's

**What it does:** A **recursive CTE** is a CTE (topic 162) that **refers to itself**. It starts from a small set of rows, then repeatedly uses the rows it just produced to make more, until nothing new appears.
**Why it is used:** Some data has **no fixed depth**: reply threads, org charts, folders, "friends of friends." Ordinary SQL can't loop, and a recursive CTE is SQL's loop.
**When to use it:** Tree and graph questions, and generating sequences.

**Analogy:** A **ripple in a pond**. A stone drops (the starting rows), the first ripple creates the second, the second creates the third, and it stops when the ripples die out.

### The smallest example: a countdown
```sql
WITH RECURSIVE countdown(val) AS (
  SELECT 3
  UNION
  SELECT val - 1 FROM countdown WHERE val > 1
)
SELECT val FROM countdown;
```
**Output:**
```
 val
-----
   3
   2
   1
(3 rows)
```

### The anatomy
```sql
WITH RECURSIVE name(columns) AS (
  non-recursive term        ← the starting rows (the "base case")
  UNION [ALL]
  recursive term            ← refers to `name` itself
)
SELECT ... FROM name;
```
| Part | In the countdown | Job |
|---|---|---|
| `WITH RECURSIVE` | | Allows the CTE to refer to itself |
| `countdown(val)` | | The CTE name and its column names |
| **Non-recursive term** | `SELECT 3` | Runs **once** and supplies the first row |
| `UNION` / `UNION ALL` | | Joins the two terms (topic 62) |
| **Recursive term** | `SELECT val - 1 FROM countdown WHERE val > 1` | Runs **again and again**, each time on the previous round's rows |
| **Stopping condition** | `WHERE val > 1` | Makes the recursive term return **no rows** eventually |
| Outer `SELECT` | `SELECT val FROM countdown` | Reads the finished result |

### `UNION` vs `UNION ALL`
| | `UNION` | `UNION ALL` |
|---|---|---|
| **Duplicate rows** | Removed (also across rounds) | Kept |
| **Protects against some loops** | Sometimes (topic 174) | ❌ No |
| **Speed** | Slower (must compare rows) | Faster |
| **Use when** | Duplicates are possible and unwanted | Rows can't repeat, or you want to count paths |

### What ends the recursion
Postgres stops when the recursive term returns **zero new rows**. In the countdown, once `val` is `1`, the test `1 > 1` is false, so nothing is produced.

### Rules for the recursive term
| Rule | Why |
|---|---|
| Refer to the CTE **once** | It reads the previous round's rows |
| No aggregates (`COUNT`, `SUM`) in it | Not allowed in the recursive part |
| No `ORDER BY` or `LIMIT` in it | Not implemented there |
| Same number of columns, and the **same types**, as the base | Otherwise you get an error (topic 173) |

### Versus plain `generate_series`
For a simple sequence, you don't need recursion:
```sql
SELECT generate_series(3, 1, -1) AS val;
```
**Output:** `3`, `2`, `1`. Use recursion when each row depends on a **previous row's data**, and not just a counter.

> ⚠️ **Warning:** **No stopping condition means an endless loop.** Before experimenting, protect yourself with a timeout: `SET statement_timeout = '5s';` (topic 174).

> ⚠️ **Warning:** Rows come out in the order generated, but SQL doesn't promise it. Add `ORDER BY` in the outer query when order matters.

> ⚠️ **Warning:** The `RECURSIVE` keyword is needed **once**, right after `WITH`, even if only one of several CTEs is recursive.

> 🏆 **Golden Rule:** **A recursive CTE is a starting query, plus a query that builds on the previous round, plus a way to stop.** If you can name all three, you can write one.



## 🪜 166. Recursive CTE's Step by Step

**What it does:** Walks through **exactly how Postgres evaluates** a recursive CTE, using a **working table** that holds only the **previous round's rows**.
**Why it is used:** Most recursive-CTE mistakes come from a wrong mental picture. Once you see the rounds, the behavior is easy to predict.
**When to use it:** Before writing any recursive query, and whenever one returns something surprising.

**Analogy:** A **relay race with a baton.** Each runner (round) starts from where the **previous runner** finished, not from the beginning, and the finishing line (no new rows) ends the race.

### The algorithm
| Step | What Postgres does |
|---|---|
| 1 | Run the **non-recursive term** once. Its rows go into the **result** and into the **working table** |
| 2 | Run the **recursive term**, where the CTE name means **the working table only** (the last round's rows) |
| 3 | Add the new rows to the **result**. They also **replace** the working table |
| 4 | Repeat steps 2 and 3 until the recursive term returns **no rows** |
| 5 | Hand the **whole result** to the outer query |

### Trace of the countdown from topic 170
```
SELECT 3
UNION
SELECT val - 1 FROM countdown WHERE val > 1
```
| Round | Working table (input) | Recursive term output | Result so far |
|---|---|---|---|
| 0 (base) | | 3 | 3 |
| 1 | 3 | 3 > 1, so 2 | 3, 2 |
| 2 | 2 | 2 > 1, so 1 | 3, 2, 1 |
| 3 | 1 | 1 > 1 is false, so **nothing** | **stop** |

### See the rounds with a counter column
```sql
WITH RECURSIVE countdown(val, round) AS (
  SELECT 3, 0
  UNION
  SELECT val - 1, round + 1 FROM countdown WHERE val > 1
)
SELECT round, val FROM countdown ORDER BY round;
```
**Output:**
```
 round | val
-------+-----
     0 |   3
     1 |   2
     2 |   1
(3 rows)
```

### Example 2: a running total
```sql
WITH RECURSIVE totals(n, running_total) AS (
  SELECT 1, 1
  UNION ALL
  SELECT n + 1, running_total + (n + 1)
  FROM totals
  WHERE n < 5
)
SELECT n, running_total FROM totals;
```
**Output:**
```
 n | running_total
---+---------------
 1 |             1
 2 |             3
 3 |             6
 4 |            10
 5 |            15
(5 rows)
```
| Round | Working table `(n, total)` | New row |
|---|---|---|
| 0 | | (1, 1) |
| 1 | (1, 1) | (2, 1 + 2 = 3) |
| 2 | (2, 3) | (3, 3 + 3 = 6) |
| 3 | (3, 6) | (4, 6 + 4 = 10) |
| 4 | (4, 10) | (5, 10 + 5 = 15) |
| 5 | (5, 15) | `5 < 5` is false, so **stop** |

The recursive term **carries data forward**: each new row is built from the previous one's `running_total`.

### The recursive term sees **only the last round**
It doesn't re-read the whole result. That's why the work per round stays small.

### The stopping condition checks the **previous** row
```sql
WITH RECURSIVE doubling(n) AS (
  SELECT 1
  UNION ALL
  SELECT n * 2 FROM doubling WHERE n < 100
)
SELECT n FROM doubling;
```
**Output:**
```
  n
-----
   1
   2
   4
   8
  16
  32
  64
 128
(8 rows)
```
The result **overshoots** to `128`. At `64`, the test `64 < 100` passes, so `128` is produced. Then at `128`, `128 < 100` fails, which stops it. To keep the result at or under 100, test the **new** value: `SELECT n * 2 FROM doubling WHERE n * 2 <= 100`.

### An emergency brake: `LIMIT` on the outer query
PostgreSQL evaluates a recursive CTE **lazily**, only as far as the outer query needs. This stops even a CTE with no end:
```sql
WITH RECURSIVE forever(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM forever
)
SELECT n FROM forever LIMIT 5;
```
**Output:**
```
 n
---
 1
 2
 3
 4
 5
(5 rows)
```
Treat this as a safety net while experimenting, not a design. Always write a real stopping condition.

> ⚠️ **Warning:** **Data from rounds earlier than the last isn't visible** to the recursive term. If you need the history (for example, to avoid revisiting a node), carry it along in a column (topic 174).

> ⚠️ **Warning:** `SELECT n * 2 ... WHERE n < 100` tests the **old** row. Check whether you want to stop **before** or **after** crossing the limit.

> ⚠️ **Warning:** `LIMIT` on the outer query can hide a missing stopping condition, and the same query would loop forever without it in another database.

> 🏆 **Golden Rule:** **Round 0 is the base. Every later round uses only the previous round's rows. The loop ends when a round adds nothing.**






## 🌳 167. Why Use Recursive CTE's

**What it does:** Shows the **problems** recursive CTEs solve: data of **unknown depth**, such as "friends of friends of friends," and why joins and app-side loops fall short.
**Why it is used:** A join handles a **fixed** number of steps. A recursive CTE handles **any** number, in one query.
**When to use it:** Whenever you hear "all the ... below this," "everything connected to ...," or "within N steps."

**Analogy:** Finding **everyone in your extended family.** Parents are one step, grandparents are two, great-grandparents are three, and you don't know in advance how far back it goes.

### Practice data: a small follow graph
This table uses the same idea as `followers` (topic 128), but with a bigger, deeper network to explore. It's a separate table, so your real `followers` data stays untouched.
```sql
\c social_app

DROP TABLE IF EXISTS follow_demo;

CREATE TABLE follow_demo (
  follower_id INTEGER NOT NULL,
  leader_id INTEGER NOT NULL,
  PRIMARY KEY (follower_id, leader_id)
);

INSERT INTO follow_demo (follower_id, leader_id) VALUES
  (1, 2), (1, 3),
  (2, 4), (3, 4), (3, 5),
  (4, 6), (5, 6), (5, 7),
  (6, 8), (7, 8),
  (8, 9);
```
**Output:**
```
You are now connected to database "social_app" as user "postgres".
DROP TABLE
CREATE TABLE
INSERT 0 11
```
Each row means "`follower_id` follows `leader_id`." (This column order is the reverse of the real `followers` table, so double-check which is which.)
```sql
SELECT follower_id, ARRAY_AGG(leader_id ORDER BY leader_id) AS follows
FROM follow_demo
GROUP BY follower_id
ORDER BY follower_id;
```
**Output:**
```
 follower_id | follows
-------------+---------
           1 | {2,3}
           2 | {4}
           3 | {4,5}
           4 | {6}
           5 | {6,7}
           6 | {8}
           7 | {8}
           8 | {9}
(8 rows)
```
**The picture:**
```
1 ─► 2 ─► 4 ─► 6 ─► 8 ─► 9
 \         ▲    ▲    ▲
  └─► 3 ───┤    │    │
       └─► 5 ───┴─► 7 ┘
```

### The question
> **Who might user 1 like to follow?** People that 1's followed accounts follow, and the accounts **they** follow, and so on.

### Attempt 1: a join (a fixed number of steps)
**Exactly two steps from user 1:**
```sql
SELECT DISTINCT b.leader_id
FROM follow_demo AS a
JOIN follow_demo AS b ON b.follower_id = a.leader_id
WHERE a.follower_id = 1
ORDER BY b.leader_id;
```
**Output:**
```
 leader_id
-----------
         4
         5
(2 rows)
```
Three steps need **another join**. Four steps need yet another. And **"until it runs out"** can't be written at all, because a query has a fixed number of `JOIN`s.

### Attempt 2: loop in your app
```tsx
let current = [1];
const seen = new Set();
while (current.length) {
  const rows = await db.$queryRaw`SELECT leader_id FROM follow_demo WHERE follower_id = ANY(${current})`;
  // ...collect and repeat
}
```
Each pass is **a separate round trip** to the database. A deep network means dozens of queries, and the logic lives outside SQL.

### Attempt 3: a recursive CTE (any depth, one query)
```sql
WITH RECURSIVE reachable(user_id) AS (
  SELECT leader_id FROM follow_demo WHERE follower_id = 1
  UNION
  SELECT f.leader_id
  FROM follow_demo AS f
  JOIN reachable AS r ON f.follower_id = r.user_id
)
SELECT user_id FROM reachable ORDER BY user_id;
```
**Output:**
```
 user_id
---------
       2
       3
       4
       5
       6
       7
       8
       9
(8 rows)
```
Everyone reachable from user 1, however deep. `UNION` also merges the repeats (several paths lead to user 4). Topic 173 builds this properly, with a depth limit.

### What recursive CTEs are good for
| Problem | Example |
|---|---|
| **Hierarchies** | Reply threads (the comment topics in the Next.js notes), org charts, category trees, folders |
| **Graphs and networks** | Friend suggestions, "degrees of separation," routes between places |
| **Parts explosions** | "Everything needed to build this product" |
| **Generating data** | Calendars, number sequences, filling date gaps |
| **Paths** | The full chain from a leaf up to its root |

### Choosing
| Situation | Use |
|---|---|
| A **known, small** number of levels | Joins |
| An **unknown or varying** depth | **A recursive CTE** |
| A simple number or date sequence | `generate_series` |
| One-off analysis on a huge graph | Consider a graph tool or precomputing, because recursion can be heavy |

> ⚠️ **Warning:** **Real graphs have cycles** (A follows B follows A). Without a guard, a recursive query can loop forever or blow up (topic 174).

> ⚠️ **Warning:** Recursion over a **big, highly connected** graph can return millions of rows. Always limit the depth.

> ⚠️ **Warning:** Index the join column (`follow_demo(follower_id)` here, covered by the primary key) because the recursive term runs a join **every round**.

> 🏆 **Golden Rule:** **If the depth isn't known in advance, a join can't do it, and a loop in your app is slow.** That's the job for a recursive CTE.





## 🚶 168. Walking Through Recursion

**What it does:** Traces the suggestion query from topic 173 **round by round**, and then shows how to protect recursion from **cycles** and runaway queries.
**Why it is used:** Seeing the working table change each round turns recursion from magic into arithmetic.
**When to use it:** When debugging a recursive query, or before running one on a real, loopy graph.

**Analogy:** **Watching the ripples spread**, ring by ring, and then putting a fence around the pond so the water can't flow in a circle forever.

**Data:** `follow_demo` (topic 172). Edges, written as follower to leader: 1→2, 1→3, 2→4, 3→4, 3→5, 4→6, 5→6, 5→7, 6→8, 7→8, 8→9.

### The query, with `UNION ALL`
```sql
WITH RECURSIVE reachable(user_id, depth) AS (
  SELECT leader_id, 1
  FROM follow_demo
  WHERE follower_id = 1
  UNION ALL
  SELECT f.leader_id, r.depth + 1
  FROM follow_demo AS f
  JOIN reachable AS r ON f.follower_id = r.user_id
  WHERE r.depth < 3
)
SELECT depth AS round,
       COUNT(*) AS rows_added,
       ARRAY_AGG(user_id ORDER BY user_id) AS users
FROM reachable
GROUP BY depth
ORDER BY depth;
```
**Output:**
```
 round | rows_added |    users
-------+------------+-------------
     1 |          2 | {2,3}
     2 |          3 | {4,4,5}
     3 |          4 | {6,6,6,7}
(3 rows)
```

### The walkthrough
**Round 0 (the base term).** User 1 follows 2 and 3.
```
Working table:  (2, depth 1)  (3, depth 1)
Result so far:  2 rows
```
**Round 1.** For each working-table row, find who that user follows:

| Working row | Their edges | New rows |
|---|---|---|
| (2, 1) | 2→4 | (4, 2) |
| (3, 1) | 3→4, 3→5 | (4, 2), (5, 2) |

```
New working table:  (4,2) (4,2) (5,2)        ← user 4 appears TWICE
Result so far:      5 rows
```
**Round 2.** `depth` is 2, and `2 < 3` passes:

| Working row | Their edges | New rows |
|---|---|---|
| (4, 2) | 4→6 | (6, 3) |
| (4, 2) | 4→6 | (6, 3) |
| (5, 2) | 5→6, 5→7 | (6, 3), (7, 3) |

```
New working table:  (6,3) (6,3) (6,3) (7,3)
Result so far:      9 rows
```
**Round 3.** The working rows have `depth = 3`, and `3 < 3` is **false**, so the recursive term returns **nothing**. **Recursion stops**, and the outer query sees all **9 rows**.

### The picture
```
Round 0:   2   3
           │ ╲ │ ╲
Round 1:   4   4   5
           │   │  ╱ ╲
Round 2:   6   6  6   7
```
With `UNION ALL` every **route** is its own row, which is why `6` appears three times. With `UNION`, the repeats are merged each round:

| | `UNION ALL` | `UNION` |
|---|---|---|
| Round 1 rows | (4,2) (4,2) (5,2) | (4,2) (5,2) |
| Round 2 rows | (6,3) x3, (7,3) | (6,3) (7,3) |
| **Total rows** | **9** | **6** |
| Work per round | Grows with the number of routes | Stays small |

### Why this matters for speed
On a densely connected graph, the number of **routes** grows explosively with depth, and `UNION ALL` keeps every one. `UNION` keeps each `(user, depth)` once, so the work stays manageable.

### Danger: cycles
Add an edge back to the start: user 9 follows user 1. Now the network is a **loop**:
```
1 → 2 → 4 → 6 → 8 → 9 → 1 → 2 → ...
```
A recursive query with no depth limit would **never end**, because the loop never stops producing new rows.

### Guard 1: a depth limit (used above)
`WHERE r.depth < 3` guarantees an end.

### Guard 2: remember the path, and never revisit a node
Carry the nodes visited so far in an array:
```sql
BEGIN;

INSERT INTO follow_demo (follower_id, leader_id) VALUES (9, 1);

WITH RECURSIVE walk(user_id, depth, path) AS (
  SELECT leader_id, 1, ARRAY[follower_id, leader_id]
  FROM follow_demo
  WHERE follower_id = 1
  UNION ALL
  SELECT f.leader_id, w.depth + 1, w.path || f.leader_id
  FROM follow_demo AS f
  JOIN walk AS w ON f.follower_id = w.user_id
  WHERE NOT f.leader_id = ANY (w.path)
)
SELECT COUNT(*) AS paths,
       COUNT(DISTINCT user_id) AS users,
       MAX(depth) AS longest
FROM walk;

ROLLBACK;
```
**Output:**
```
BEGIN
INSERT 0 1
 paths | users | longest
-------+-------+---------
    17 |     8 |       5
(1 row)
```
The query ended even though the data has a loop. When a branch reaches user 9 (depth 5), the next step would revisit user 1, which is already in its `path`, so `NOT f.leader_id = ANY (w.path)` blocks it. `ROLLBACK` removed the extra edge, so your table is back to 11 rows.

On **PostgreSQL 14 and newer**, the `CYCLE` clause does this for you: `CYCLE user_id SET is_cycle USING path`. Check the docs for your version.

### Guard 3: a timeout while you experiment
```sql
SET statement_timeout = '5s';
```
**Output:**
```
SET
```
A runaway query is **cancelled** after five seconds with `ERROR: canceling statement due to statement timeout`. Reset it when you're done:
```sql
RESET statement_timeout;
```

### Guard 4: stop early when you only need a few rows
`LIMIT` on the **outer** query stops evaluation as soon as enough rows exist (topic 171). It works as a brake, but isn't a substitute for a real stopping condition.

### Debugging checklist
| Symptom | Likely cause |
|---|---|
| Runs forever, or hits the timeout | No stopping condition, or a **cycle** |
| Same user appears many times | `UNION ALL` with several routes. Use `UNION`, `DISTINCT`, or `MIN(depth)` |
| Results stop too early | The depth limit is too small, or the stopping test checks the wrong row |
| Wrong results | A join in the recursive term on the wrong column |
| Slow | A missing index on the join column, or a huge number of routes |

### Clean up
```sql
DROP TABLE IF EXISTS follow_demo;
```
**Output:**
```
DROP TABLE
```

> ⚠️ **Warning:** **Cycles are normal in real data** (mutual follows are a cycle of length 2). Guard against them **before** running on production data.

> ⚠️ **Warning:** A growing `path` array costs memory on every row. On big graphs, prefer `UNION` or the `CYCLE` clause over long arrays.

> ⚠️ **Warning:** Recursive queries can be heavy. Test with `EXPLAIN` (topic 154), and **limit the depth** in any query exposed to users.

> 🏆 **Golden Rule:** **Walk through the rounds on paper, then fence the loop.** A depth limit or a visited-path check is what makes a recursive query safe to run.





## ✍️ 169. Writing the Query

**What it does:** Builds the **friend-suggestion query** one piece at a time: the starting rows, the recursive step, the stopping condition, and a final `SELECT` that adds usernames and ranks the results.
**Why it is used:** Writing a recursive query in stages (and **running each stage**) is the reliable way to get one right.
**When to use it:** As the template for any "start here, then keep following links" query.

**Analogy:** **Building with LEGO in layers.** Lay the base, check it holds, add the next layer, and only then add the roof.

**Data:** the `follow_demo` table from topic 172, and the seed `users` from topic 135 (user 1 is `monahan93`).

### Stage 1: the starting rows (the base case)
Who does user 1 follow directly?
```sql
SELECT leader_id AS user_id, 1 AS depth
FROM follow_demo
WHERE follower_id = 1;
```
**Output:**
```
 user_id | depth
---------+-------
       2 |     1
       3 |     1
(2 rows)
```
`depth` records how many steps from user 1. Run this **by itself** before going on.

### Stage 2: the recursive step
Take the rows from the last round, and find who **they** follow:
```sql
SELECT f.leader_id, r.depth + 1
FROM follow_demo AS f
JOIN reachable AS r ON f.follower_id = r.user_id;
```
`reachable` is the CTE we're defining, so this can't run on its own yet. It says: "for each person found last round, follow their links, and add one to the depth."

### Stage 3: assemble it, with a stopping condition
```sql
WITH RECURSIVE reachable(user_id, depth) AS (
  SELECT leader_id, 1
  FROM follow_demo
  WHERE follower_id = 1

  UNION

  SELECT f.leader_id, r.depth + 1
  FROM follow_demo AS f
  JOIN reachable AS r ON f.follower_id = r.user_id
  WHERE r.depth < 3
)
SELECT user_id, depth
FROM reachable
ORDER BY depth, user_id;
```
**Output:**
```
 user_id | depth
---------+-------
       2 |     1
       3 |     1
       4 |     2
       5 |     2
       6 |     3
       7 |     3
(6 rows)
```
`WHERE r.depth < 3` is the **stopping condition**: it stops after three steps. Without it, the query would also follow the chain on to users 8 and 9.

### Stage 4: the final `SELECT`, with names, and only real suggestions
Users 2 and 3 are **already followed** (depth 1), so suggest only people at depth 2 or more:
```sql
WITH RECURSIVE reachable(user_id, depth) AS (
  SELECT leader_id, 1
  FROM follow_demo
  WHERE follower_id = 1
  UNION
  SELECT f.leader_id, r.depth + 1
  FROM follow_demo AS f
  JOIN reachable AS r ON f.follower_id = r.user_id
  WHERE r.depth < 3
)
SELECT u.username, MIN(r.depth) AS hops
FROM reachable AS r
JOIN users AS u ON u.id = r.user_id
GROUP BY u.id
HAVING MIN(r.depth) > 1
ORDER BY hops, u.username;
```
**Output:**
```
 username  | hops
-----------+------
 99stroman |    2
 alyson14  |    2
 gwen20    |    3
 rosalia64 |    3
(4 rows)
```
`MIN(r.depth)` keeps each person's **shortest** route, and `HAVING` drops the ones already followed (topic 56).

### Variation: rank by how many routes lead there
Switch to `UNION ALL` so that every route stays as its own row, then count them. The more routes, the stronger the suggestion.
```sql
WITH RECURSIVE reachable(user_id, depth) AS (
  SELECT leader_id, 1
  FROM follow_demo
  WHERE follower_id = 1
  UNION ALL
  SELECT f.leader_id, r.depth + 1
  FROM follow_demo AS f
  JOIN reachable AS r ON f.follower_id = r.user_id
  WHERE r.depth < 3
)
SELECT u.username, r.depth, COUNT(*) AS routes
FROM reachable AS r
JOIN users AS u ON u.id = r.user_id
WHERE r.depth > 1
GROUP BY u.id, r.depth
ORDER BY r.depth, routes DESC, u.username;
```
**Output:**
```
 username  | depth | routes
-----------+-------+--------
 99stroman |     2 |      2
 alyson14  |     2 |      1
 gwen20    |     3 |      3
 rosalia64 |     3 |      1
(4 rows)
```
`99stroman` is reached two ways (1, then 2, then 4, and 1, then 3, then 4), and `gwen20` three ways.

### A different start user
Change the base query, or pass it from your app:
```sql
WHERE follower_id = 5
```
In `psql` you can use a variable: `\set start 5`, then `WHERE follower_id = :start`.

### Common errors
**The base and recursive terms have different types:**
```sql
WITH RECURSIVE t(n) AS (
  SELECT 1
  UNION ALL
  SELECT n * 1.5 FROM t WHERE n < 5
)
SELECT * FROM t;
```
**Output:**
```
ERROR:  recursive query "t" column 1 has type integer in non-recursive term but type numeric overall
LINE 2:   SELECT 1
                 ^
HINT:  Cast the output of the non-recursive term to the correct type.
```
**Fix:** `SELECT 1::numeric`.

**An aggregate in the recursive term:**
```sql
WITH RECURSIVE t(n) AS (
  SELECT 1
  UNION ALL
  SELECT MAX(n) + 1 FROM t WHERE n < 5
)
SELECT * FROM t;
```
**Output:**
```
ERROR:  aggregate functions are not allowed in a recursive query's recursive term
```
Do aggregates in the **outer** query instead.

| Mistake | Symptom |
|---|---|
| No stopping condition | Runs forever (or until the timeout) |
| Forgetting `RECURSIVE` | `ERROR: relation "reachable" does not exist` |
| Different column types | The "has type integer ... but type numeric" error above |
| Joining the wrong column | Wrong or empty results |
| `COUNT(*)` after a `LEFT JOIN` | Counts empty rows (topic 53) |

### The writing recipe
| Step | Do |
|---|---|
| 1 | Write and run the **base** query alone |
| 2 | Add the recursive term, with an **explicit depth limit** |
| 3 | Run it with a plain `SELECT` over the CTE, and check the rows |
| 4 | Only then join, group, and rank |
| 5 | Decide between `UNION` and `UNION ALL` |

> ⚠️ **Warning:** **Always set a depth limit while developing.** You can remove it later, once you know the graph has no loops.

> ⚠️ **Warning:** `UNION` removes **whole-row** duplicates. Because `depth` is part of the row, the same person reached at **different depths** isn't a duplicate. Use `MIN(depth)` to collapse them.

> ⚠️ **Warning:** Don't suggest the user to themselves. In a graph with cycles, add `AND f.leader_id <> 1`.

> 🏆 **Golden Rule:** **Base query, recursive step, stopping condition, final `SELECT`.** Build them in that order, and run every stage.