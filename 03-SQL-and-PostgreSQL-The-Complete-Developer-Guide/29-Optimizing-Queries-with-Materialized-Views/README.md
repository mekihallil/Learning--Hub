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