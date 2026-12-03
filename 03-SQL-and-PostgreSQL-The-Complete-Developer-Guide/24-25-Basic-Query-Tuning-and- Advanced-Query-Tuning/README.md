## 🔄 153. The Query Processing Pipeline

**What it does:** Describes the **four stages** every SQL statement passes through: **parse, rewrite, plan, execute**. The **planner** stage is where Postgres decides *how* to run your query, and it's what `EXPLAIN` shows.
**Why it is used:** The planner can pick many different ways to get the same answer. Knowing the stages tells you where an error comes from, and where to look when a query is slow.
**When to use it:** Whenever you read an error message, or an `EXPLAIN` plan.

**Analogy:** A **restaurant order**. The waiter checks you used real menu items (parse), swaps "the usual" for the actual dishes (rewrite), the head chef plans the cheapest order of cooking (plan), and the kitchen cooks (execute).

### The four stages
| Stage | What happens | How you see it |
|---|---|---|
| **1. Parse** | Checks the grammar, then resolves names and types (tables, columns) | Syntax errors, `column does not exist` |
| **2. Rewrite** | Expands **views** and rules into the underlying tables | `EXPLAIN` shows the real tables, not the view |
| **3. Plan** | Lists possible plans, **estimates the cost** of each, picks the cheapest | `EXPLAIN`, and `Planning Time` |
| **4. Execute** | Runs the chosen plan and returns rows | `EXPLAIN ANALYZE`, `Execution Time`, runtime errors |

### Set up the practice table
```sql
\c social_app
```
**Output:**
```
You are now connected to database "social_app" as user "postgres".
```
```sql
DROP TABLE IF EXISTS plan_demo;

CREATE TABLE plan_demo AS
SELECT g AS id, g % 100 AS bucket
FROM generate_series(1, 100000) AS g;

ANALYZE plan_demo;
```
**Output:**
```
DROP TABLE
SELECT 100000
ANALYZE
```
`bucket` repeats 0 to 99, so each value appears 1,000 times.

### Stage 1 errors: parse
```sql
SELEC * FROM users;
```
**Output:**
```
ERROR:  syntax error at or near "SELEC"
LINE 1: SELEC * FROM users;
        ^
```
```sql
SELECT nope FROM users;
```
**Output:**
```
ERROR:  column "nope" does not exist
LINE 1: SELECT nope FROM users;
               ^
```
Neither query touched any data, since they failed before planning.

### Stage 2: rewrite
```sql
CREATE VIEW big_buckets AS
SELECT id, bucket FROM plan_demo WHERE bucket > 90;

EXPLAIN SELECT * FROM big_buckets;
```
**Output:**
```
CREATE VIEW
                       QUERY PLAN
------------------------------------------------------------
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=9000 width=8)
   Filter: (bucket > 90)
(2 rows)
```
The view `big_buckets` **vanished** from the plan. The rewriter replaced it with its query on `plan_demo`.

### Stage 3: the planner uses statistics
The planner can't peek at the data. It reads **summary statistics** stored by `ANALYZE`:
```sql
SELECT relpages, reltuples::bigint AS reltuples
FROM pg_class WHERE relname = 'plan_demo';
```
**Output:**
```
 relpages | reltuples
----------+-----------
      443 |    100000
(1 row)
```
```sql
SELECT attname, n_distinct, null_frac, avg_width
FROM pg_stats WHERE tablename = 'plan_demo' ORDER BY attname;
```
**Output:**
```
 attname | n_distinct | null_frac | avg_width
---------+------------+-----------+-----------
 bucket  |        100 |         0 |         4
 id      |         -1 |         0 |         4
(2 rows)
```
`n_distinct = -1` means "every value is different." From these numbers the planner works out that `bucket = 7` should match about 1,000 rows, **before** running anything.

### Stage 4 errors: execute
```sql
SELECT 1 / (id - id) FROM plan_demo LIMIT 1;
```
**Output:**
```
ERROR:  division by zero
```
This can only fail **while rows are being processed**.

### Planning and execution times
```sql
EXPLAIN ANALYZE SELECT * FROM plan_demo WHERE bucket = 7;
```
**Output (times will differ):**
```
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=1000 width=8) (actual time=0.0xx..x.xxx rows=1000 loops=1)
   Filter: (bucket = 7)
   Rows Removed by Filter: 99000
 Planning Time: 0.xxx ms
 Execution Time: x.xxx ms
```
`Planning Time` is stage 3 and `Execution Time` is stage 4.

> ⚠️ **Warning:** **Stale statistics lead to bad plans.** After loading or changing lots of data, run `ANALYZE table_name;` (autovacuum does this in the background, but not instantly).

> ⚠️ **Warning:** The planner chooses by **estimated** cost. The plan it picks isn't always the fastest in reality (topic 155).

> ⚠️ **Warning:** A prepared statement or an ORM may **reuse** a plan, so the plan for one value isn't always the plan for the next.

> 🏆 **Golden Rule:** **Parse, rewrite, plan, execute.** Errors come from stages 1 and 4, and slowness is usually decided at stage 3.