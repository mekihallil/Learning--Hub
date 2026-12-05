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