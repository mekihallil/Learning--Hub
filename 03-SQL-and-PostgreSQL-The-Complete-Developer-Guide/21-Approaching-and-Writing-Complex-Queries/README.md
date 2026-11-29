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




## 🖼️ 138. Posts by a Particular User

**What it does:** Lists the posts written by **one user**, found by **username** (with a join) or by **id** (directly), and shows the "posts per user" summary.
**Why it is used:** A profile page is exactly this query: "show me everything this person posted."
**When to use it:** Any time you know the user and want their rows from a child table.

**Analogy:** Asking the librarian for **every book by one author**. First find the author, then follow the author's number to the books.

**Data:** the seed from topic 135.

### By username, with a join
```sql
SELECT p.id, p.url, p.caption
FROM posts AS p
JOIN users AS u ON u.id = p.user_id
WHERE u.username = 'alyson14'
ORDER BY p.id;
```
**Output:**
```
 id |       url       | caption
----+-----------------+-----------
  4 | http://four.jpg | Beach day
  5 | http://five.jpg | Coffee
  6 | http://six.jpg  | Hike
(3 rows)
```
`JOIN users ON users.id = posts.user_id` follows the foreign key (topic 37), and `WHERE` filters the joined rows (topic 47).

### By username, with a subquery
```sql
SELECT id, url, caption
FROM posts
WHERE user_id = (SELECT id FROM users WHERE username = 'alyson14')
ORDER BY id;
```
**Output:** the same three rows. This works because `username` is `UNIQUE`, so the inner query returns **at most one** row (topic 72).

### By id (the fastest)
If you already have the id, skip the join:
```sql
SELECT id, url, caption FROM posts WHERE user_id = 5 ORDER BY id;
```
The `posts_user_id_idx` index from topic 130 makes this lookup fast.

### A user with no posts
```sql
SELECT p.id, p.url
FROM posts AS p
JOIN users AS u ON u.id = p.user_id
WHERE u.username = 'kyle_h';
```
**Output:**
```
 id | url
----+-----
(0 rows)
```
That's not an error, there are simply no rows. Users who don't exist give the same empty result, so your app must tell the two cases apart.

### Posts per user (the summary)
```sql
SELECT u.username, COUNT(p.id) AS posts
FROM users AS u
LEFT JOIN posts AS p ON p.user_id = u.id
GROUP BY u.id
ORDER BY posts DESC, u.username;
```
**Output:**
```
 username  | posts
-----------+-------
 alyson14  |     3
 monahan93 |     2
 pferrer   |     2
 rosalia64 |     2
 gwen20    |     1
 joany77   |     1
 mara_t    |     1
 99stroman |     0
 kyle_h    |     0
 si93onis  |     0
(10 rows)
```
`LEFT JOIN` plus `COUNT(p.id)` keeps users with zero posts (topic 53). The counts add up to **12**, the number of posts.

### Join or subquery?
| | Join | Subquery |
|---|---|---|
| **Needs columns from `users`** | ✅ Yes | ❌ No |
| **Needs the user to be unique** | No | ✅ Yes, or use `IN` |
| **Reads like** | "Posts joined to their user" | "Posts where the user is X" |

### In Prisma
```tsx
const posts = await db.post.findMany({
  where: { user: { username } },
  orderBy: { id: "asc" },
});
```
Check the Prisma docs for your version.

> ⚠️ **Warning:** **Text comparison is case-sensitive.** `'Alyson14'` finds nothing. Use `LOWER(u.username) = LOWER('Alyson14')` if you want to ignore case (topic 9).

> ⚠️ **Warning:** Always add `ORDER BY` to a list. Without it, the order isn't guaranteed (topic 59).

> ⚠️ **Warning:** `= (subquery)` breaks if the inner query ever returns two rows. Prefer `IN` when uniqueness isn't guaranteed.

> 🏆 **Golden Rule:** **Follow the foreign key.** The user's id lives in `posts.user_id`, so filter on it directly when you have the id, and join when you only have the name.