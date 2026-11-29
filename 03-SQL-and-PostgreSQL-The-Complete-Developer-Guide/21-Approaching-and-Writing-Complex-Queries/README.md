## 🌱 135. Adding Some Data

**What it does:** Fills the finished schema with a realistic set of rows (10 users, 12 posts, comments, likes, tags, hashtags, followers) using one **seed script**.
**Why it is used:** Queries only get interesting with data. A script means you can reload the exact same data whenever you break it.
**When to use it:** After building the schema (topics 129 to 134), before practicing queries.

**Analogy:** Stocking a new shop with **sample goods**, so you can practice serving customers before the real stock arrives.

### The seed script

```sql
INSERT INTO users (username, email, phone) VALUES
  ('monahan93', 'monahan@example.com', NULL),
  ('pferrer', NULL, '555-0102'),
  ('si93onis', 'si93@example.com', NULL),
  ('99stroman', 'stroman@example.com', NULL),
  ('alyson14', 'alyson14@example.com', NULL),
  ('gwen20', 'gwen20@example.com', NULL),
  ('rosalia64', 'rosalia64@example.com', NULL),
  ('joany77', 'joany77@example.com', NULL),
  ('kyle_h', 'kyle_h@example.com', NULL),
  ('mara_t', 'mara_t@example.com', NULL);

INSERT INTO likes (user_id, comment_id) VALUES (3,1), (6,3), (1,4);

INSERT INTO tags (post_id, user_id, x, y) VALUES
  (1, 2, 120, 80), (1, 3, 300, 150), (1, 4, NULL, NULL);
``

### Why the insert order matters
| Order | Reason |
|---|---|
| `users` first | Everything else points at it |
| `posts`, then `comments` | A comment needs a post |
| `likes` after both | A like points at a post or a comment |
| `hashtags` before `post_hashtags` | The join table needs both sides |

### Other ways to load data
| Way | Use it for |
|---|---|
| Multi-row `INSERT ... VALUES` (above) | Small, hand-written seed data |
| `\copy table (cols) FROM 'file.csv' WITH (FORMAT csv, HEADER)` | A CSV on **your** computer. `\copy` runs in `psql` on your side |
| Server-side `COPY` | Files on the **server**, and it needs superuser rights |
| `generate_series` | Quickly making thousands of fake rows |

**Making lots of fake rows:**
```sql
CREATE TEMP TABLE fake_users AS
SELECT g AS id, 'user' || g AS username
FROM generate_series(1, 1000) AS g;

SELECT COUNT(*) FROM fake_users;
```
**Output:**
```
SELECT 1000
 count
-------
  1000
(1 row)
```
`TEMP` means it disappears when your session ends.

> ⚠️ **Warning:** **`TRUNCATE ... CASCADE` deletes every row** in the listed tables, with no confirmation. Run this seed only on your practice database.

> ⚠️ **Warning:** Without `RESTART IDENTITY`, the id counters keep going, so ids won't match the outputs here (topic 26).

> 🏆 **Golden Rule:** **Keep seed data in a script, not in your head.** If you can rebuild your data in one command, you can experiment fearlessly.





## 🔝 137. Highest User ID's Exercise

**What it does:** A short exercise on finding the **highest ids**, using `ORDER BY ... DESC`, `LIMIT`, `MAX`, and a subquery. The solutions are below each task.
**Why it is used:** "The newest N" and "the biggest one" are everyday questions, and there are two different tools for them.
**When to use it:** After topics 59 to 61 (sorting and `LIMIT`) and 51 (`MAX`). Try each task before reading its solution.

**Analogy:** Finding the **newest members** of a club by their **membership numbers**, the highest numbers being the latest to join.

**Data:** reload the seed from topic 135 first, so your ids match.

---

### Task 1: the three users with the highest ids
**Expected output:**
```
 id | username
----+----------
 10 | mara_t
  9 | kyle_h
  8 | joany77
(3 rows)
```
**Solution:**
```sql
SELECT id, username
FROM users
ORDER BY id DESC
LIMIT 3;
```
Sort **highest first**, then cut the slice (topic 61). Without `ORDER BY`, `LIMIT 3` returns arbitrary rows.

---

### Task 2: the single highest id, as a plain number
**Expected output:**
```
 max
-----
  10
(1 row)
```
**Solution:**
```sql
SELECT MAX(id) FROM users;
```

**`MAX` vs `ORDER BY ... LIMIT 1`:**
| Want | Use |
|---|---|
| Just the **number** | `MAX(id)` |
| The whole **row** (the username too) | `ORDER BY id DESC LIMIT 1` |

You can't write `SELECT username, MAX(id) FROM users;`, because `username` isn't grouped or aggregated (topic 52).

---

### Task 3: the highest id among users who have **no posts**
**Expected output:**
```
 highest_id
------------
          9
(1 row)
```
**Solution:**
```sql
SELECT MAX(id) AS highest_id
FROM users AS u
WHERE NOT EXISTS (
  SELECT 1 FROM posts AS p WHERE p.user_id = u.id
);
```
Users 3, 4, and 9 have no posts, and the highest of those ids is 9. `NOT EXISTS` is safe even if `user_id` could ever be `NULL` (topic 73).

---

### Task 4 (stretch): the highest-id user who has written a comment
**Expected output:**
```
 id | username
----+-----------
  7 | rosalia64
(1 row)
```
**Solution:**
```sql
SELECT id, username
FROM users
WHERE id IN (SELECT user_id FROM comments)
ORDER BY id DESC
LIMIT 1;
```
Users 2, 3, 5, 6, and 7 have commented. User 7 is the highest.

### Common mistakes
| Mistake | What happens |
|---|---|
| `LIMIT 3` without `ORDER BY id DESC` | Three arbitrary rows |
| `ORDER BY id` (no `DESC`) | The **lowest** ids |
| `SELECT username, MAX(id)` | `ERROR: column "users.username" must appear in the GROUP BY clause or be used in an aggregate function` |

> ⚠️ **Warning:** **A high `id` doesn't always mean newest.** Ids can have gaps, and rows can be imported out of order. For "most recent," sort by `created_at`.

> ⚠️ **Warning:** **Never get the next id with `MAX(id) + 1`.** Two people can read the same maximum at the same moment. Let `SERIAL` generate ids and use `RETURNING id` (topic 26).

> 🏆 **Golden Rule:** **Want the number? `MAX`. Want the row? `ORDER BY ... DESC LIMIT n`.**