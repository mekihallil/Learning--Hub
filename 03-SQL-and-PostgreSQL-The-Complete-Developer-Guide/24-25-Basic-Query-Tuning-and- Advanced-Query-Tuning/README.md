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






## 🔬 154. Explain and Explain Analyze

**What it does:** `EXPLAIN` shows the **plan** the planner chose and its **estimated** cost, without running the query. `EXPLAIN ANALYZE` **runs** the query and adds the **real** row counts and times beside the estimates.
**Why it is used:** It's how you stop guessing about performance. You can see what Postgres actually does and compare what it expected against what happened.
**When to use it:** Any time a query is slow, or before and after you add an index.

**Analogy:** `EXPLAIN` is the **GPS route preview** (estimated time). `EXPLAIN ANALYZE` is the **trip report** after driving it (real time), so you can compare.

### The two commands
| | `EXPLAIN` | `EXPLAIN ANALYZE` |
|---|---|---|
| **Runs the query?** | ❌ No | ✅ **Yes** |
| **Shows** | Plan, estimated cost, estimated rows | Plan **plus** actual time, actual rows, loops |
| **Safe for `DELETE` / `UPDATE`?** | ✅ Yes | ❌ It really changes data |

### A first look
```sql
EXPLAIN SELECT * FROM plan_demo WHERE bucket = 7;
```
**Output:**
```
                       QUERY PLAN
------------------------------------------------------------
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=1000 width=8)
   Filter: (bucket = 7)
(2 rows)
```

### Reading one plan line
```
Seq Scan on plan_demo  (cost=0.00..1693.00 rows=1000 width=8) (actual time=0.0xx..x.xxx rows=1000 loops=1)
```
| Piece | Meaning |
|---|---|
| `Seq Scan` | The **node type**: read the whole table in order |
| `on plan_demo` | Which table |
| `cost=0.00..1693.00` | **Startup cost** to get the first row, then **total cost** (topic 159) |
| `rows=1000` | **Estimated** rows this node returns |
| `width=8` | Estimated bytes per row |
| `actual time=0.0xx..x.xxx` | **Real** milliseconds: first row, then all rows |
| `rows=1000` (second) | **Actual** rows returned |
| `loops=1` | How many times the node ran |
| `Filter` | A condition applied to every row read |
| `Rows Removed by Filter` | Rows read and thrown away |

### Add `BUFFERS` to see the blocks touched
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM plan_demo WHERE bucket = 7;
```
**Output (times will differ):**
```
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=1000 width=8) (actual time=0.0xx..x.xxx rows=1000 loops=1)
   Filter: (bucket = 7)
   Rows Removed by Filter: 99000
   Buffers: shared hit=443
 Planning Time: 0.xxx ms
 Execution Time: x.xxx ms
```
`shared hit=443` is every block of the table (topic 145). In recent PostgreSQL versions, `ANALYZE` includes `BUFFERS` automatically. On older versions, add it yourself.

### A plan is a tree
```sql
EXPLAIN SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket;
```
**Output:**
```
                           QUERY PLAN
-----------------------------------------------------------------
 HashAggregate  (cost=1943.00..1944.00 rows=100 width=12)
   Group Key: bucket
   ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=4)
(3 rows)
```
**Read it from the inside out.** The **most indented** node (`Seq Scan`) runs first and feeds its rows **up** to the node above (`HashAggregate`). The arrow `->` marks a child.

### Common node types
| Node | Meaning |
|---|---|
| `Seq Scan` | Read the entire table |
| `Index Scan` | Use an index to find rows, then fetch them from the table |
| `Index Only Scan` | Answer from the index alone |
| `Bitmap Index Scan` and `Bitmap Heap Scan` | Collect matching row addresses first, then fetch them in block order |
| `Sort` | Sort rows (needs all input first) |
| `HashAggregate` / `GroupAggregate` | `GROUP BY` and aggregates |
| `Nested Loop`, `Hash Join`, `Merge Join` | Three ways to join tables |
| `Limit` | Stop after N rows |

### Other useful options
| Option | Use |
|---|---|
| `EXPLAIN (ANALYZE, VERBOSE)` | Shows output columns and more detail |
| `EXPLAIN (COSTS OFF)` | Hides the cost numbers, for a cleaner plan |
| `EXPLAIN (ANALYZE, TIMING OFF)` | Cuts per-step timing overhead |
| `EXPLAIN (FORMAT JSON)` | Machine-readable output for visual tools |

### Test `UPDATE` and `DELETE` safely
```sql
BEGIN;

EXPLAIN ANALYZE DELETE FROM plan_demo WHERE bucket = 7;

ROLLBACK;
```
**Output (shape):**
```
BEGIN
 Delete on plan_demo  (cost=... rows=0 width=0) (actual time=... rows=0 loops=1)
   ->  Seq Scan on plan_demo  (cost=... rows=1000 width=6) (actual ... rows=1000 loops=1)
         Filter: (bucket = 7)
 ...
ROLLBACK
```
The delete really ran, then `ROLLBACK` undid it. Check with `SELECT COUNT(*) FROM plan_demo;`, which still gives `100000`.

### In pgAdmin
The Query Tool's **Explain** and **Explain Analyze** buttons draw the same plan as a diagram (topic 86).

> ⚠️ **Warning:** **`EXPLAIN ANALYZE` runs the statement.** Without `BEGIN` and `ROLLBACK`, a `DELETE` or `UPDATE` is permanent.

> ⚠️ **Warning:** The cost numbers are **estimates in made-up units**, not milliseconds. Use `actual time` for real speed.

> ⚠️ **Warning:** Overhead from timing can make `EXPLAIN ANALYZE` slower than the plain query. Compare it with `\timing` too.

> 🏆 **Golden Rule:** **Read the tree from the inside out, and compare estimated rows with actual rows.** A big gap between them is where plans go wrong (topic 155).




## 🕵️ 155. Solving an Explain Mystery

**What it does:** A worked **detective case**: `EXPLAIN` says a query will return **10 rows**, but it returns **1,000**. The mystery is why the planner was wrong, and how to fix it.
**Why it is used:** Slow queries are often caused by **bad row estimates**. A planner that expects 10 rows may pick a plan that's terrible for 1,000.
**When to use it:** Whenever `rows=` in the plan is far from `actual rows=`.

**Analogy:** A weather forecast that says **"1% chance of rain"** because it treats two clouds as unrelated, when they're actually **the same cloud** seen twice.

### The setup: two columns that always match
```sql
DROP TABLE IF EXISTS mystery;

CREATE TABLE mystery AS
SELECT g % 100 AS a, g % 100 AS b
FROM generate_series(1, 100000) AS g;

ANALYZE mystery;
```
**Output:**
```
DROP TABLE
SELECT 100000
ANALYZE
```
In every row, `a` and `b` are **equal**.

### Clue 1: each filter alone is estimated correctly
```sql
EXPLAIN SELECT * FROM mystery WHERE a = 7;
```
**Output:**
```
 Seq Scan on mystery  (cost=0.00..1693.00 rows=1000 width=8)
   Filter: (a = 7)
```
`rows=1000` is right. `b = 7` gives the same.

### Clue 2: both filters together are not
```sql
EXPLAIN ANALYZE SELECT * FROM mystery WHERE a = 7 AND b = 7;
```
**Output (times will differ, and the estimate may be 9 to 11):**
```
 Seq Scan on mystery  (cost=0.00..1943.00 rows=10 width=8) (actual time=0.0xx..x.xxx rows=1000 loops=1)
   Filter: ((a = 7) AND (b = 7))
   Rows Removed by Filter: 99000
```
**Estimated 10, actual 1000.** That's off by a factor of 100.

### The solution: the planner assumes **independence**
It multiplies the two probabilities:
```
P(a = 7)  = 0.01
P(b = 7)  = 0.01
P(both)   = 0.01 x 0.01 = 0.0001   →   100000 x 0.0001 = 10 rows
```
That's right **if the columns are unrelated**. Here `b` is always equal to `a`, so the second filter removes **nothing**: the truth is `0.01`, or 1,000 rows. Real-life examples of linked columns: **city and country**, **brand and model**, **zip code and state**.

### The fix: tell Postgres the columns are related
```sql
CREATE STATISTICS mystery_a_b (dependencies) ON a, b FROM mystery;
ANALYZE mystery;
```
**Output:**
```
CREATE STATISTICS
ANALYZE
```
```sql
SELECT dependencies FROM pg_stats_ext WHERE statistics_name = 'mystery_a_b';
```
**Output:**
```
          dependencies
--------------------------------
 {"1 => 2": 1.000000, "2 => 1": 1.000000}
(1 row)
```
`"1 => 2": 1.0` means "knowing column 1 completely determines column 2." Now re-check:
```sql
EXPLAIN SELECT * FROM mystery WHERE a = 7 AND b = 7;
```
**Output (about 1000):**
```
 Seq Scan on mystery  (cost=0.00..1943.00 rows=1000 width=8)
   Filter: ((a = 7) AND (b = 7))
```
The estimate matches the real number.

### Why it matters: a wrong estimate changes the plan
With `rows=10`, Postgres might choose a **nested loop** or an **index scan**, which are great for 10 rows and awful for 1,000. A correct estimate lets it choose the right join method and the right scan.

### The usual suspects for a wrong estimate
| Cause | Symptom | Fix |
|---|---|---|
| **Stale statistics** | Estimate matches an **old** table size | `ANALYZE table;` |
| **Columns that move together** | `AND` estimates too **low** (this case) | `CREATE STATISTICS ... (dependencies)` |
| **A skewed column** | One value is very common, but the estimate says average | Raise detail: `ALTER TABLE t ALTER COLUMN c SET STATISTICS 500; ANALYZE t;` |
| **A calculation on the column** | Postgres has no statistics for `id + 0` or `LOWER(name)` | An expression index, or `CREATE STATISTICS` on the expression |
| **A function in the filter** | The estimate is a flat **one third** (topic 158) | Rewrite it, or give the function a selectivity hint |

### The detective's checklist
1. Run `EXPLAIN ANALYZE`, and compare `rows=` (estimated) with `actual rows=`.
2. Find the **first node** where they diverge.
3. Ask: is it stale? Related columns? An expression?
4. Fix the statistics, and re-run `EXPLAIN`.

### Clean up
```sql
DROP TABLE mystery;
```
**Output:**
```
DROP TABLE
```
(The extended statistics object is dropped with the table.)

> ⚠️ **Warning:** `CREATE STATISTICS` only helps the kinds of statistics you ask for (`dependencies`, `ndistinct`, `mcv`) and needs a fresh `ANALYZE` to take effect.

> ⚠️ **Warning:** A wrong estimate **at the bottom** of a big plan gets worse as it flows upward. Fix the **earliest** mismatch first.

> ⚠️ **Warning:** `rows=` is an estimate **per loop**. Inside a nested loop, multiply by `loops=` to get the total.

> 🏆 **Golden Rule:** **When a query is slow, look for the node where estimated rows and actual rows stop agreeing.** That's where the planner got confused.




## 🧭 156. Developing an Intuitive Understanding of Cost

**What it does:** Builds a **feel for what "cost" means**: a number the planner assigns to a plan, using a few small prices for the basic things Postgres does (reading a block, handling a row, running an operator).
**Why it is used:** The planner picks the **lowest-cost** plan. If you understand the prices, you can predict which plan wins and why.
**When to use it:** When reading `cost=` in any plan, or wondering why Postgres chose one plan over another.

**Analogy:** **Shopping with a price list.** Bread costs 1, a taxi ride costs 4, and a small errand costs a few cents. The planner adds up each plan's shopping list and buys the cheapest.

### The price list
```sql
SHOW seq_page_cost;
SHOW random_page_cost;
SHOW cpu_tuple_cost;
SHOW cpu_index_tuple_cost;
SHOW cpu_operator_cost;
```
**Output (the defaults):**
```
 seq_page_cost
---------------
 1
 random_page_cost
------------------
 4
 cpu_tuple_cost
----------------
 0.01
 cpu_index_tuple_cost
----------------------
 0.005
 cpu_operator_cost
-------------------
 0.0025
```
| Setting | Default | Charged for |
|---|---|---|
| `seq_page_cost` | **1.0** | Reading one block **in order** |
| `random_page_cost` | **4.0** | Reading one block **at random** |
| `cpu_tuple_cost` | **0.01** | Handling one row |
| `cpu_index_tuple_cost` | **0.005** | Handling one index entry |
| `cpu_operator_cost` | **0.0025** | One operator or function call (`=`, `+`, `>`) |

**The unit of cost is "one sequential block read."** Everything else is priced relative to it.

### The intuitions
| Intuition | Why |
|---|---|
| A **random** read costs **4x** a sequential one | Disks (and caches) favor reading in order |
| Handling a row costs **1%** of a block read | CPU is cheap per row, but there can be millions |
| A filter test costs **a quarter** of that | `0.0025` per test |
| So rows add up **faster than you'd think** | 100,000 rows x 0.0125 = 1,250 |

### Our table, by cost
```sql
EXPLAIN SELECT * FROM plan_demo;
```
**Output:**
```
 Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=8)
```
```sql
EXPLAIN SELECT * FROM plan_demo WHERE bucket = 7;
```
**Output:**
```
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=1000 width=8)
```
**Where the 1,693 goes:**

| Part | Cost | Share |
|---|---|---|
| 443 blocks, read in order | 443 | 26% |
| 100,000 rows handled | 1,000 | 59% |
| 100,000 filter tests | 250 | 15% |

Even a plain full scan is **mostly CPU per row**, not disk. That's why wide or narrow rows, and the number of filters, change the cost.

### Cost ladder (for this table)
| Query | Plan | Cost |
|---|---|---|
| `SELECT * ... LIMIT 5` | Seq Scan with a `Limit` | about **0.07** |
| `SELECT * ...` (all rows) | Seq Scan | **1,443** |
| `... WHERE bucket = 7` | Seq Scan with one filter | **1,693** |
| `... WHERE bucket = 7 AND id < 500` | Seq Scan with two filters | **1,943** |

Each extra filter adds `100000 x 0.0025 = 250`.

### Cost is relative, not milliseconds
| Fact | Meaning |
|---|---|
| A plan with cost 1,000 isn't "1,000 ms" | Cost is only for **comparing plans on the same server** |
| Doubling the cost doesn't double the time | Caches, hardware, and concurrency all interfere |
| The planner is **estimating** | It never ran the plan |

### The prices can be tuned
```sql
SET random_page_cost = 1.1;
SHOW random_page_cost;
```
**Output:**
```
SET
 random_page_cost
------------------
 1.1
```
Fast SSDs make random reads almost as cheap as sequential ones, so many servers lower `random_page_cost` to about `1.1`, which makes index scans look more attractive. Put it back with:
```sql
RESET random_page_cost;
```
**Output:**
```
RESET
```

> ⚠️ **Warning:** **Don't compare costs from different servers or different settings.** They're only meaningful against each other, inside one plan comparison.

> ⚠️ **Warning:** Changing the price list changes **every** plan. Test any change to cost settings on realistic data before using it in production.

> ⚠️ **Warning:** The prices are a **model**. A table that's fully cached in memory is faster than the model predicts, and a cold one is slower.

> 🏆 **Golden Rule:** **Cost = blocks read + rows handled + operators run, each at a fixed price.** The planner just adds up each plan and picks the smallest total.




## 🧮 157. Calculating Cost by Hand

**What it does:** Shows how to **compute a sequential scan's cost yourself** from three numbers (blocks, rows, filters), and check it against `EXPLAIN`. It also works out a `HashAggregate`.
**Why it is used:** When you can reproduce the planner's number, you understand exactly what it's charging for, and you can predict the effect of a change before running it.
**When to use it:** To build trust in `EXPLAIN`, and to answer "why is this plan so expensive?"

**Analogy:** **Checking the restaurant's bill yourself.** Add up each dish and the tax. If your total matches the bill, you know exactly what you paid for.

### The formula for a sequential scan
```
cost = blocks   x seq_page_cost            (reading the table)
     + rows     x cpu_tuple_cost           (handling each row)
     + rows     x cpu_operator_cost x Q    (testing Q filter conditions)
```
### Step 1: get the two table numbers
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
### Step 2: three worked examples
**No filter** (`Q = 0`):
```
443 x 1.0  +  100000 x 0.01  =  443 + 1000  =  1443.00
```
```sql
EXPLAIN SELECT * FROM plan_demo;
```
**Output:**
```
 Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=8)
```
**One filter** (`Q = 1`):
```
1443 + 100000 x 0.0025  =  1443 + 250  =  1693.00
```
```sql
EXPLAIN SELECT * FROM plan_demo WHERE bucket = 7;
```
**Output:**
```
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=1000 width=8)
```
**Two filters** (`Q = 2`):
```
1443 + 2 x 250  =  1943.00
```
```sql
EXPLAIN SELECT * FROM plan_demo WHERE bucket = 7 AND id < 500;
```
**Output (the row estimate may differ slightly):**
```
 Seq Scan on plan_demo  (cost=0.00..1943.00 rows=5 width=8)
   Filter: ((id < 500) AND (bucket = 7))
```
All three match. ✅

### Let SQL do the arithmetic
```sql
SELECT
  relpages,
  reltuples::bigint AS reltuples,
  ROUND((relpages * 1.0 + reltuples * 0.01 + reltuples * 0.0025)::numeric, 2) AS seq_scan_cost
FROM pg_class
WHERE relname = 'plan_demo';
```
**Output:**
```
 relpages | reltuples | seq_scan_cost
----------+-----------+---------------
      443 |    100000 |       1693.00
(1 row)
```

### The other two numbers in the plan
| Number | How it's worked out | Our example |
|---|---|---|
| `rows=` | `reltuples x selectivity` | `100000 x 0.01 = 1000` |
| `width=` | Sum of the **selected** column sizes | `id` (4) + `bucket` (4) = **8**. Selecting only `bucket` gives **4** |

### Change a price and predict the answer
**Row handling costs double:**
```sql
SET cpu_tuple_cost = 0.02;
EXPLAIN SELECT * FROM plan_demo;
```
**Prediction:** `443 + 100000 x 0.02 = 2443.00`
**Output:**
```
SET
 Seq Scan on plan_demo  (cost=0.00..2443.00 rows=100000 width=8)
```
```sql
RESET cpu_tuple_cost;
```
**Block reads cost double:**
```sql
SET seq_page_cost = 2;
EXPLAIN SELECT * FROM plan_demo;
```
**Prediction:** `443 x 2 + 1000 = 1886.00`
**Output:**
```
SET
 Seq Scan on plan_demo  (cost=0.00..1886.00 rows=100000 width=8)
```
```sql
RESET seq_page_cost;
```
Predicting the new number correctly means you understand the formula.

### A `HashAggregate` by hand
```sql
EXPLAIN SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket;
```
**Output:**
```
 HashAggregate  (cost=1943.00..1944.00 rows=100 width=12)
   Group Key: bucket
   ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=4)
```
| Step | Cost |
|---|---|
| Child scan (all rows, no filter) | 1443.00 |
| Hash each row's group key: `100000 x 0.0025` | + 250 |
| Run `COUNT` on each row: `100000 x 0.0025` | + 250 |
| **Startup cost** | **1943.00** |
| Output the groups: `100 x 0.01` | + 1 |
| **Total cost** | **1944.00** |

### What's harder to do by hand
| Plan | Why |
|---|---|
| **Index scans** | They depend on index size, tree height, and how well the table's order matches the index (correlation) |
| **Joins** | They depend on row estimates from both sides |
| **Sorts that spill to disk** | They depend on `work_mem` |

Seq scans and simple aggregates are exact. Treat the rest as "close enough to reason about."

> ⚠️ **Warning:** Postgres uses the **current size** of the table file, not only the stored `relpages`, so after big inserts the cost can change even before the next `ANALYZE`.

> ⚠️ **Warning:** `SET` only affects your **current session**. Always `RESET` after an experiment, so your later plans aren't confusing.

> ⚠️ **Warning:** Your row estimate for a filtered query may differ by a few rows from mine. The **cost** only changes if the table's block count differs.

> 🏆 **Golden Rule:** **Seq scan cost = blocks + 0.01 per row + 0.0025 per row per filter.** If you can predict the number, you understand the plan.





## ➕ 158. A Touch More on Costs

**What it does:** Covers what else feeds into a cost: **expensive functions**, **sorting**, **settings that change plans** (`work_mem`, `enable_*`), and the cost knobs you can adjust.
**Why it is used:** Not everything costs `0.0025`. A slow function can swamp the whole plan, and some settings flip the planner's decision without any change to your query.
**When to use it:** When a plan's cost looks higher than the formula in topic 157 predicts.

**Analogy:** The price list from topic 156 covers **groceries**. This topic covers the **special items**: a service that costs far more than a loaf of bread, and the "storage fee" when you run out of shelf space.

### Costs of other operations
| Operation | What it costs |
|---|---|
| Built-in operator (`=`, `+`, `<`) | `cpu_operator_cost` x 1 = 0.0025 |
| A function you write (plpgsql and similar) | `cpu_operator_cost` x the function's **COST** (default **100**) |
| Hashing or comparing grouping columns | 0.0025 per row, per column |
| Sorting `N` rows | Roughly `2 x 0.0025 x N x log2(N)` in comparisons |
| Reading a block at random | `random_page_cost` = 4.0 |

### Experiment: a function is expensive by default
```sql
CREATE FUNCTION slow_check(n integer) RETURNS boolean
LANGUAGE plpgsql
AS $$ BEGIN RETURN n = 7; END $$;
```
**Output:**
```
CREATE FUNCTION
```
```sql
EXPLAIN SELECT * FROM plan_demo WHERE slow_check(bucket);
```
**Output:**
```
 Seq Scan on plan_demo  (cost=0.00..26443.00 rows=33333 width=8)
   Filter: slow_check(bucket)
```
**The arithmetic:**
```
443  +  100000 x 0.01  +  100000 x (0.0025 x 100)
=  443  +  1000  +  25000   =   26443.00
```
A plpgsql function is assumed to cost **100 operators per call**, so the filter alone costs 25,000. That's about 15 times the plain scan.

**Tell Postgres the function is cheap:**
```sql
ALTER FUNCTION slow_check(integer) COST 1;

EXPLAIN SELECT * FROM plan_demo WHERE slow_check(bucket);
```
**Output:**
```
ALTER FUNCTION
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=33333 width=8)
   Filter: slow_check(bucket)
```
Back to `1693.00`, the same as a built-in operator.

### Notice `rows=33333`
Postgres knows nothing about what your function returns, so it guesses that **one third** of the rows pass (100,000 x 0.3333). That's a built-in default, and it's a common source of the estimate mismatches in topic 155.

### Quals run cheapest first
With several conditions, the planner orders them so **cheap tests run first**, hoping to skip the expensive ones. Giving expensive functions a realistic `COST` helps it choose well.

### Sorting costs more than scanning
```sql
EXPLAIN SELECT * FROM plan_demo ORDER BY bucket;
```
**Output (the exact numbers depend on `work_mem` and the version):**
```
 Sort  (cost=9xxx.xx..9xxx.xx rows=100000 width=8)
   Sort Key: bucket
   ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=8)
```
Sorting **all** rows costs several times the scan beneath it, because of the `N log N` comparisons. If the sort doesn't fit in `work_mem`, it spills to disk and costs more still.

### Settings that change plans
| Setting | Effect |
|---|---|
| `work_mem` (default **4MB**) | Memory for each sort or hash. Too small, and Postgres spills to disk or chooses a different plan |
| `effective_cache_size` | Tells the planner how much data is likely cached, which makes index scans look cheaper |
| `random_page_cost` | Lower it (about 1.1) on SSDs |
| `enable_seqscan`, `enable_indexscan`, `enable_hashjoin`, ... | Switch plan types **off** to see the alternative |

**See the second-best plan (diagnosis only):**
```sql
SET enable_seqscan = off;
EXPLAIN SELECT * FROM plan_demo WHERE bucket = 7;
RESET enable_seqscan;
```
With no index on `bucket`, Postgres still has to scan the table. The plan is a `Seq Scan` marked as disabled. Once an index exists (topic 161), this trick shows the cost of the **plan the planner rejected**.

### Clean up
```sql
DROP FUNCTION slow_check(integer);
```
**Output:**
```
DROP FUNCTION
```

> ⚠️ **Warning:** **Never leave `enable_*` switched off in production.** They're for experiments. A plan that's wrong today may be right tomorrow when the data changes.

> ⚠️ **Warning:** A user-defined function in a `WHERE` clause can **prevent index use** and distort estimates. Prefer plain expressions where you can.

> ⚠️ **Warning:** Set `COST` only to a value you've reasoned about. A wrong number makes plans worse, not better.

> 🏆 **Golden Rule:** **Cost isn't only blocks and rows.** Expensive functions, sorts that spill, and cost settings all move the number, so check which part of the formula changed.




## ⏱️ 159. Startup vs Total Costs

**What it does:** Explains the **two numbers** in `cost=0.00..1693.00`. The first is the **startup cost** (work before the **first** row can come out), and the second is the **total cost** (work to return **all** rows).
**Why it is used:** They show whether a node **streams** rows (cheap to start) or must finish everything first (expensive to start). That decides how well `LIMIT` helps.
**When to use it:** Reading any plan, and understanding why `LIMIT 1` is instant on one query and slow on another.

**Analogy:** A **bakery**. A baker who hands you rolls **as they come out of the oven** has a tiny startup cost. A baker who must **bake the whole batch** before giving you any has a big startup cost, even if you only want one roll.

### What the two numbers mean
```
cost=  1943.00  ..  1944.00
       startup      total
       (first row)  (all rows)
```
| | Startup cost | Total cost |
|---|---|---|
| **Means** | Work before the first row is ready | Work to produce every row |
| **Always** | Less than or equal to the total | Greater than or equal to the startup |

### Streaming nodes: startup near zero
```sql
EXPLAIN SELECT * FROM plan_demo;
```
**Output:**
```
 Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=8)
```
A sequential scan can return the first row **immediately**, so startup is `0.00`.

### Blocking nodes: startup is almost the whole cost
```sql
EXPLAIN SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket;
```
**Output:**
```
 HashAggregate  (cost=1943.00..1944.00 rows=100 width=12)
   Group Key: bucket
   ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=4)
```
Startup is **1943**, and the total is **1944**. Postgres can't output a single group until it has read **every** row, because any row might belong to any group.

| Node | Startup | Why |
|---|---|---|
| `Seq Scan` | about **0** | Streams rows as it reads |
| `Index Scan` | **small** (descending the tree, such as 0.29) | Streams rows in index order |
| `Sort` | **High** | Must read and sort **all** input before the first row |
| `HashAggregate` | **High** | Must read all input first |
| `Hash Join` | **High** (builds a hash table first) | Must read one whole side first |

### `LIMIT` takes a fraction of the work
`Limit` estimates how much of the child's **run** cost it needs:
```
limit cost = startup + (total - startup) x (rows wanted / rows available)
```
**On a streaming node:**
```sql
EXPLAIN SELECT * FROM plan_demo LIMIT 1;
```
**Output:**
```
 Limit  (cost=0.00..0.01 rows=1 width=8)
   ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=8)
```
`0 + 1443 x (1 / 100000) = 0.01443`, so about **0.01**. It reads **one row** and stops.

**On a blocking node:**
```sql
EXPLAIN SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket LIMIT 1;
```
**Output:**
```
 Limit  (cost=1943.00..1943.01 rows=1 width=12)
   ->  HashAggregate  (cost=1943.00..1944.00 rows=100 width=12)
         Group Key: bucket
         ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=4)
```
`1943 + (1944 - 1943) x (1 / 100) = 1943.01`. Asking for **one** group still costs **1943**, because the whole table must be read before any group exists.

### The comparison
| Query | Cost | Why |
|---|---|---|
| `SELECT * FROM plan_demo LIMIT 1` | **0.01** | The first row streams straight out |
| `... GROUP BY bucket LIMIT 1` | **1943.01** | Everything must be processed first |

### Startup cost in `EXPLAIN ANALYZE`
```sql
EXPLAIN ANALYZE SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket;
```
**Output (times will differ):**
```
 HashAggregate  (cost=1943.00..1944.00 rows=100 width=12) (actual time=xx.xxx..xx.xxx rows=100 loops=1)
```
The **actual time** also has two parts: when the first row was ready, then when the last row was done. For a `HashAggregate` they're almost the same.

### Why you care
| Situation | What to do |
|---|---|
| An interactive page shows "the first 20 rows" | Prefer plans with a **low startup cost**, such as an index in the `ORDER BY` order |
| A report needs all the rows | **Total** cost matters most |
| `ORDER BY ... LIMIT 10` is slow | A sort has high startup. An index that matches the order can remove it |

> ⚠️ **Warning:** **`LIMIT` doesn't always make a query cheap.** If the node beneath it is blocking (a sort or an aggregate), the whole input is still processed.

> ⚠️ **Warning:** The planner picks plans using the `LIMIT` too. The same query can get a **different plan** with and without `LIMIT`.

> 🏆 **Golden Rule:** **The first number is "time to first row," and the second is "time to last row."** Streaming nodes start fast, blocking nodes start slow, and `LIMIT` only helps the streaming kind.





## ⬆️ 160. Costs Flow Up

**What it does:** Shows that in a plan **tree**, each parent's cost **includes** its children's costs. The numbers grow from the bottom to the top, and the top node's total is the whole query's estimated cost.
**Why it is used:** To find the **expensive part** of a plan, you compare a node with its child. The **jump** between them is the work that node adds.
**When to use it:** Reading any multi-step plan.

**Analogy:** A **relay race.** Each runner's finishing time includes every previous runner's leg, so the **last** time is the whole race. To see how long one runner took, subtract the previous runner's time.

### A three-level plan
```sql
EXPLAIN SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket ORDER BY bucket;
```
**Output:**
```
 Sort  (cost=1947.32..1947.57 rows=100 width=12)
   Sort Key: bucket
   ->  HashAggregate  (cost=1943.00..1944.00 rows=100 width=12)
         Group Key: bucket
         ->  Seq Scan on plan_demo  (cost=0.00..1443.00 rows=100000 width=4)
```

### Read it bottom to top
| Node | Total cost | Work this node added |
|---|---|---|
| `Seq Scan` | **1443.00** | 1443.00 (its own: reading and handling all rows) |
| `HashAggregate` | **1944.00** | 1944.00 - 1443.00 = **501.00** |
| `Sort` | **1947.57** | 1947.57 - 1944.00 = **3.57** |

The **top** number, `1947.57`, is the estimated cost of the **whole query**.

### Why each parent includes its child
```
HashAggregate startup = child total (1443.00) + 250 + 250 = 1943.00
HashAggregate total   = 1943.00 + 100 groups x 0.01       = 1944.00

Sort startup = child total (1944.00) + comparisons         = 1947.32
Sort total   = 1947.32 + 100 rows x 0.0025                 = 1947.57
```
The sorting comparisons come to `2 x 0.0025 x 100 x log2(100)`, or about **3.32**. Every parent **starts from its child's total**, since it can't begin until the child has delivered everything.

### Costs flow up, not down
| Direction | What travels |
|---|---|
| **Rows** | Flow **up**: the scan hands rows to the aggregate, which hands groups to the sort |
| **Costs** | Add up **as they flow up** |
| **Row counts** shrink | 100,000 rows become 100 groups. Later nodes are **cheaper per node**, because they handle fewer rows |

### The one exception: `Limit`
```sql
EXPLAIN SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket LIMIT 1;
```
**Output:**
```
 Limit  (cost=1943.00..1943.01 rows=1 width=12)
   ->  HashAggregate  (cost=1943.00..1944.00 rows=100 width=12)
```
The parent's total (**1943.01**) is **smaller** than the child's (**1944.00**), because `Limit` only needs a fraction of the child's run (topic 159).

### Finding the expensive node
| Step | Look for |
|---|---|
| 1 | The top node's total: the whole query's estimate |
| 2 | Go **down** the tree, and find the node where the cost **jumps the most** from its child |
| 3 | That node's own work is what to reduce (a sort, a hash, a scan) |

In the plan above the **`HashAggregate`** adds 501, far more than the `Sort`'s 3.57, so a faster query would come from handling fewer rows into the aggregate, not from the sort.

### `EXPLAIN ANALYZE` times flow up too
```sql
EXPLAIN ANALYZE SELECT bucket, COUNT(*) FROM plan_demo GROUP BY bucket ORDER BY bucket;
```
**Output (times will differ):**
```
 Sort  (cost=1947.32..1947.57 rows=100 width=12) (actual time=xx.xxx..xx.xxx rows=100 loops=1)
   ->  HashAggregate  (cost=... ) (actual time=xx.xxx..xx.xxx rows=100 loops=1)
         ->  Seq Scan on plan_demo  (cost=... ) (actual time=0.0xx..x.xxx rows=100000 loops=1)
```
Each parent's `actual time` also **includes** its children. The parent's last time is always at least the child's.

### A gotcha: `loops`
Inside a nested loop, a child may run many times. Its `actual time` and `rows` are **per loop**, so multiply by `loops=` to get the total.

### Totals at a glance
| | Where the number is |
|---|---|
| Cost of the whole query | The **top** node's total |
| Cost of one step | That node's total **minus** its child's total |
| Time of one step | Same subtraction on `actual time` (and multiply by `loops`) |

> ⚠️ **Warning:** **Don't add up every node's cost** to get the query's cost. That counts children again and again. The top node is already the sum.

> ⚠️ **Warning:** With several children (like a join), the parent includes **all** of them, so the work it adds is its total minus the **sum** of its children's totals.

> ⚠️ **Warning:** A parent with a **lower** total than its child is normal under a `Limit`, and anywhere a node stops early.

> 🏆 **Golden Rule:** **The top number is the whole query, and the work at each step is the jump from its child.** Find the biggest jump, and fix that node.





## 🙋 161. Use My Index!

**What it does:** A troubleshooting guide for the most common frustration: **you created an index, but Postgres still scans the whole table**. It lists the usual reasons and how to prove which one applies.
**Why it is used:** Postgres picks plans by **cost**, not by whether an index exists. An index is only used when it's the **cheapest** way, and some queries can't use it at all.
**When to use it:** Any time `EXPLAIN` shows `Seq Scan` after you added an index.

**Analogy:** Giving a traveler a **shortcut** that they ignore. Either the shortcut doesn't lead where they're going, or the main road is actually quicker for this trip.

### Create an index to test with
```sql
CREATE INDEX plan_demo_id_idx ON plan_demo (id);
ANALYZE plan_demo;
```
**Output:**
```
CREATE INDEX
ANALYZE
```

### It works when the query matches
```sql
EXPLAIN SELECT * FROM plan_demo WHERE id = 5;
```
**Output:**
```
 Index Scan using plan_demo_id_idx on plan_demo  (cost=0.29..8.31 rows=1 width=8)
   Index Cond: (id = 5)
```
The cost drops from **1693** to about **8**.

### Reason 1: the column is wrapped in a calculation
```sql
EXPLAIN SELECT * FROM plan_demo WHERE id + 0 = 5;
```
**Output (the row estimate is a flat default):**
```
 Seq Scan on plan_demo  (cost=0.00..1943.00 rows=500 width=8)
   Filter: ((id + 0) = 5)
```
The index is sorted by `id`, not by `id + 0` (topic 147). **Fix:** keep the bare column on one side, and move the math to the other (`WHERE id = 5 - 0`), or build an **expression index**.

### Reason 2: a cast on the column
```sql
EXPLAIN SELECT * FROM plan_demo WHERE id::text = '5';
```
**Output (shape):**
```
 Seq Scan on plan_demo  (cost=... rows=... width=8)
   Filter: ((id)::text = '5'::text)
```
**Fix:** compare in the column's own type (`WHERE id = 5`).

### Reason 3: too many rows match
```sql
EXPLAIN SELECT * FROM plan_demo WHERE id > 5;
```
**Output (the estimate may differ by a few rows):**
```
 Seq Scan on plan_demo  (cost=0.00..1693.00 rows=99995 width=8)
   Filter: (id > 5)
```
Almost the whole table qualifies, so **one straight read is cheaper than 99,995 index lookups**. That's correct behavior, not a bug.

**Prove it by forcing the index (diagnosis only):**
```sql
SET enable_seqscan = off;
EXPLAIN SELECT * FROM plan_demo WHERE id > 5;
RESET enable_seqscan;
```
**Output (shape):**
```
SET
 Index Scan using plan_demo_id_idx on plan_demo  (cost=0.29..3xxx.xx rows=99995 width=8)
   Index Cond: (id > 5)
RESET
```
The forced plan costs **well above 1693**, which is why the planner said no. Use this trick to **learn** why an index lost, never to fix a query in production.

### Reason 4: an index is used, but every block is still read
```sql
CREATE INDEX plan_demo_bucket_idx ON plan_demo (bucket);
ANALYZE plan_demo;

EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM plan_demo WHERE bucket = 7;
```
**Output (costs and times will differ, but the shape should match):**
```
 Bitmap Heap Scan on plan_demo  (cost=xx.xx..4xx.xx rows=1000 width=8) (actual time=... rows=1000 loops=1)
   Recheck Cond: (bucket = 7)
   Heap Blocks: exact=443
   ->  Bitmap Index Scan on plan_demo_bucket_idx  (cost=0.00..xx.xx rows=1000 width=0) (actual ... rows=1000 loops=1)
         Index Cond: (bucket = 7)
```
The index **was** used, and it still touched **all 443 blocks**: `bucket = 7` appears every 100 rows, so matching rows sit in **every** block. The plan is cheaper than a full scan because it only handles 1,000 rows, but an index doesn't always mean **fewer blocks**.

### The troubleshooting checklist
| Check | Question | Fix |
|---|---|---|
| **1. Statistics** | Is `ANALYZE` recent? | `ANALYZE table;` |
| **2. Expression** | Is the column wrapped in a function, a cast, or math? | Compare the bare column, or index the expression |
| **3. Selectivity** | Do many rows match? | Nothing. A scan is right |
| **4. Table size** | Is the table tiny? | Nothing. One block is cheapest |
| **5. Wildcard** | Does `LIKE '%abc'` start with a wildcard? | Use `LIKE 'abc%'`, or a trigram index (`pg_trgm`) |
| **6. Column order** | Is it a multi-column index, and you filter on the **second** column only? | Add an index that starts with that column |
| **7. Types** | Do the column and the value have the same type? | Cast the **value**, not the column |
| **8. Cost settings** | Are `random_page_cost` or `effective_cache_size` unrealistic for your hardware? | Tune them, and test carefully |
| **9. Different plan** | Is `Bitmap Heap Scan` showing instead of `Index Scan`? | Often correct. Compare the costs |

### The investigation recipe
1. `EXPLAIN` the query and read the node type.
2. `ANALYZE` the table and run it again.
3. Check the filter for wrapped columns and wildcards.
4. Temporarily set `enable_seqscan = off` and compare the **costs** of both plans.
5. If the index plan's cost is **higher**, the planner is right.

### Clean up
```sql
RESET ALL;

DROP VIEW IF EXISTS big_buckets;
DROP TABLE IF EXISTS plan_demo;
```
**Output:**
```
RESET
DROP VIEW
DROP TABLE
```
(The indexes go with the table.) The view must be dropped first, because it depends on the table.

> ⚠️ **Warning:** **Don't ship `enable_seqscan = off`** or other `enable_*` switches. They hide real problems and break when the data changes.

> ⚠️ **Warning:** **Don't create an index for every query that scans.** It costs on every write (topic 150), and many scans are correct.

> ⚠️ **Warning:** A plan can change with data volume. An index that's ignored on 100,000 rows can be used on 100 million. Re-test as the table grows.

> 🏆 **Golden Rule:** **Postgres uses an index when it's the cheapest plan, and only when the query is written so the index can be searched.** Check the expression, check the selectivity, then compare the costs.