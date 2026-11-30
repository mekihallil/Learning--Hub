## ⏱️ 140. Thinking About Performance

**What it does:** Introduces the section on **how fast queries run** and why. Most of the time, a query is slow because Postgres has to **read too much data from disk**.
**Why it is used:** Ten rows never feel slow. A real app has millions, and that's where design choices (indexes, query shape) start to matter.
**When to use it:** Before you "optimize" anything. Measure first, then change.

**Analogy:** A car's **dashboard**. You don't guess why the trip is slow, you read the gauges: speed, fuel, temperature.

### Where the time goes
| Cost | Meaning |
|---|---|
| Reading data | Pulling blocks of the table from disk or memory |
| Doing work on it | Filtering, sorting, joining, counting |
| Sending the result | Returning many rows costs more than returning a few |

The first one dominates. The next topics show **what a table looks like on disk**, which explains why.

### Make a table big enough to measure
```sql
DROP TABLE IF EXISTS scratch_numbers;

CREATE TABLE scratch_numbers AS
SELECT g AS id FROM generate_series(1, 100000) AS g;

ANALYZE scratch_numbers;
```
**Output:**
```
DROP TABLE
SELECT 100000
ANALYZE
```
`ANALYZE` refreshes the statistics the planner uses to estimate costs.

### Gauge 1: `\timing`
```sql
\timing on
SELECT COUNT(*) FROM scratch_numbers WHERE id = 5;
```
**Output (your time will differ):**
```
Timing is on.
 count
-------
     1
(1 row)

Time: 8.412 ms
```
Run it three times. The first run is often slower, because the data isn't in memory yet.

### Gauge 2: `EXPLAIN` shows the plan without running it
```sql
EXPLAIN SELECT * FROM scratch_numbers;
```
**Output:**
```
                           QUERY PLAN
----------------------------------------------------------------
 Seq Scan on scratch_numbers  (cost=0.00..1443.00 rows=100000 width=4)
(1 row)
```
```sql
EXPLAIN SELECT * FROM scratch_numbers WHERE id = 5;
```
**Output:**
```
                          QUERY PLAN
--------------------------------------------------------------
 Seq Scan on scratch_numbers  (cost=0.00..1693.00 rows=1 width=4)
   Filter: (id = 5)
(1 row)
```
| Piece | Meaning |
|---|---|
| `Seq Scan` | **Sequential scan:** read the **whole table**, row by row |
| `cost=0.00..1693.00` | The planner's estimate in arbitrary units (start-up cost, then total) |
| `rows=1` | Estimated rows returned |
| `width=4` | Estimated bytes per row |
| `Filter: (id = 5)` | The `WHERE` test applied to every row |

### Gauge 3: `EXPLAIN ANALYZE` runs it and reports what happened
```sql
EXPLAIN ANALYZE SELECT * FROM scratch_numbers WHERE id = 5;
```
**Output (the "actual" numbers will differ):**
```
 Seq Scan on scratch_numbers  (cost=0.00..1693.00 rows=1 width=4) (actual time=0.0xx..xx.xxx rows=1 loops=1)
   Filter: (id = 5)
   Rows Removed by Filter: 99999
 Planning Time: 0.0xx ms
 Execution Time: xx.xxx ms
```
`Rows Removed by Filter: 99999` is the clue. To find **one** row, Postgres looked at **every** row. Topics 141 to 144 explain why.

### In pgAdmin
The Query Tool has an **Explain** button (and **Explain Analyze**) that draws the plan as a diagram (topic 86).

### The performance habits
| Habit | Why |
|---|---|
| Test with **realistic amounts** of data | A plan that's fine for 10 rows can be terrible for 10 million |
| **Measure** before and after a change | Guessing is usually wrong |
| Return **only the columns and rows you need** | Less to read, less to send |
| Add indexes **for a measured problem** | Indexes help reads but slow writes (a later topic) |

> ⚠️ **Warning:** **`EXPLAIN ANALYZE` actually runs the query.** For an `UPDATE` or `DELETE`, wrap it in `BEGIN` ... `ROLLBACK` so it changes nothing (topic 18).

> ⚠️ **Warning:** Cost numbers are **estimates**, not milliseconds. Compare them to each other, and trust `Execution Time` for real speed.

> 🏆 **Golden Rule:** **Measure, don't guess.** Read the plan, find the step that does the most work, and fix that one.