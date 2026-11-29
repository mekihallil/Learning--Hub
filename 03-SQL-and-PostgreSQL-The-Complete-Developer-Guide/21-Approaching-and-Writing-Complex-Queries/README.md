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