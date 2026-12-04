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