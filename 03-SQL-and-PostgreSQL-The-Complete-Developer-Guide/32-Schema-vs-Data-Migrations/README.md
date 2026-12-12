## 🧱 193. Schema vs Data Migrations

**What it does:** Separates two kinds of change. A **schema migration** changes the **structure** (tables, columns, constraints). A **data migration** changes the **rows** so they fit the new structure.
**Why it is used:** They have different risks and speeds. Mixing them up causes most migration disasters (topic 194).
**When to use it:** Any time a change touches existing rows, not just structure.

**Analogy:** Rearranging **shelves** (schema) versus **moving the books** onto the new shelves (data).

### The two kinds
| | Schema migration | Data migration |
|---|---|---|
| **Changes** | Structure | Existing rows |
| **Typical SQL** | `CREATE`, `ALTER`, `DROP` | `UPDATE`, `INSERT ... SELECT`, `DELETE` |
| **Speed** | Usually fast | Slow on big tables |
| **Needed when** | You add or remove something | Old data must move or change |

### One change, two migrations
Replace `lat` and `lng` with one `location` column. Try it on a throwaway table:
```sql
CREATE TEMP TABLE posts_demo (id INT, lat DOUBLE PRECISION, lng DOUBLE PRECISION);
INSERT INTO posts_demo VALUES (1, 35.68, 139.69), (2, 48.86, 2.35);

ALTER TABLE posts_demo ADD COLUMN location POINT;                          -- schema
UPDATE posts_demo SET location = POINT(lng, lat) WHERE lat IS NOT NULL;    -- data

SELECT id, location FROM posts_demo ORDER BY id;
```
**Output:**
```
CREATE TABLE
INSERT 0 2
ALTER TABLE
UPDATE 2
 id |    location
----+----------------
  1 | (139.69,35.68)
  2 | (2.35,48.86)
(2 rows)
```
Without the `UPDATE`, the new column would exist but every row would be empty.

### Common data migrations
| Change | Data work needed |
|---|---|
| Split `name` into `first` and `last` | Parse every existing name |
| Add a `NOT NULL` column | Fill in a value for old rows (topic 98) |
| Merge two tables into one | Copy and reshape rows (topic 122) |
| Change a unit (dollars to cents) | Multiply every row |

> ⚠️ **Warning:** A schema-only migration can **lose information** (the failure from the story in topic 185). Ask "does existing data need to move?" every time.

> 🏆 **Golden Rule:** **Schema migrations build the new shelves, and data migrations move the books.** Plan both, and keep them separate.





## ⚠️ 194. Dangers Around Data Migrations

**What it does:** Lists what goes wrong when you migrate data on a **live** system, with the **missed-row race** as the main example.
**Why it is used:** Data migrations fail quietly. The command succeeds, and some rows are simply wrong.
**When to use it:** Before running any data migration in production.

**Analogy:** Moving house while **the mail is still arriving**. Letters that come in after you've emptied the old mailbox end up lost.

### Danger 1: rows written during the migration
Your app keeps running while the migration copies data. Old code still writes the **old** columns:
```sql
CREATE TEMP TABLE race (id SERIAL, lat DOUBLE PRECISION, lng DOUBLE PRECISION, location POINT);
INSERT INTO race (lat, lng) VALUES (35.68, 139.69), (48.86, 2.35);

UPDATE race SET location = POINT(lng, lat);                  -- the data migration runs
INSERT INTO race (lat, lng) VALUES (40.71, -74.01);          -- old code saves a new row

SELECT id, lat, lng, location FROM race ORDER BY id;
```
**Output:**
```
 id |  lat  |  lng   |    location
----+-------+--------+----------------
  1 | 35.68 | 139.69 | (139.69,35.68)
  2 | 48.86 |   2.35 | (2.35,48.86)
  3 | 40.71 | -74.01 |
(3 rows)
```
Row 3 has no `location`. The migration "worked," yet one row was missed.

### All the dangers
| Danger | What happens |
|---|---|
| **Missed rows** (above) | New rows arrive after the copy, with the old shape |
| **Old code, new schema** | The deploy isn't instant, so old servers hit the new structure |
| **Long locks** | One huge `UPDATE` locks rows for minutes, and other queries wait |
| **One giant transaction** | A failure at 99% rolls everything back, and it bloats the table (topic 143) |
| **Irreversible loss** | Dropping the old column deletes the only copy |
| **Wrong conversion** | `POINT(lat, lng)` instead of `POINT(lng, lat)` silently corrupts every row |
| **Mixed with schema changes** | A schema lock plus a slow data update stalls the whole app |

### Danger: one huge update
```sql
UPDATE posts SET location = POINT(lng, lat);   -- every row, in one transaction
```
On millions of rows this holds locks for a long time. Work in **batches** instead (topic 195).

### Check your work, always
```sql
SELECT COUNT(*) AS missed FROM race WHERE lat IS NOT NULL AND location IS NULL;
```
**Output:**
```
 missed
--------
      1
(1 row)
```
A count of zero is the goal. Anything else means rows were skipped.

> ⚠️ **Warning:** **Never drop the old column in the same step as the copy.** Keep it until you've verified the new data.

> ⚠️ **Warning:** Test the migration on a **copy of production data**, not on seed data (topic 187).

> 🏆 **Golden Rule:** **Assume rows keep arriving while you migrate.** Design the change so both old and new code keep working.






## ✅ 195. Properly Running Data and Schema Migrations

**What it does:** The safe pattern for changing a live database: **expand, backfill, switch, contract**, spread over several deploys.
**Why it is used:** At every step, old code and new code both work, and nothing is deleted until it's verified.
**When to use it:** Any change that moves or reshapes existing data on a running app.

**Analogy:** **Building a new bridge beside the old one.** Traffic moves over only after the new bridge is tested, and the old one is removed last.

### The five steps (moving `lat` and `lng` into `location`)
| Step | Type | What happens | Old code works? | New code works? |
|---|---|---|---|---|
| 1. **Expand** | Schema | Add `location` (nullable) | ✅ | ✅ |
| 2. **Dual write** | Deploy | The app writes **both** the old and new columns | ✅ | ✅ |
| 3. **Backfill** | **Data** | Copy old rows into `location`, in batches | ✅ | ✅ |
| 4. **Switch** | Deploy | The app reads **only** `location` | n/a | ✅ |
| 5. **Contract** | Schema | Drop `lat` and `lng` (later, after verifying) | n/a | ✅ |

The race from topic 194 disappears, because **new rows already fill `location`** (step 2) before the backfill touches the old ones (step 3).

### Step 1: a schema migration
```js
exports.up = (pgm) => {
  pgm.sql(`ALTER TABLE posts ADD COLUMN location POINT;`);
};
exports.down = (pgm) => {
  pgm.sql(`ALTER TABLE posts DROP COLUMN location;`);
};
```

### Step 3: a separate data migration, in batches
```sql
UPDATE posts
SET location = POINT(lng, lat)
WHERE id IN (
  SELECT id FROM posts
  WHERE lat IS NOT NULL AND location IS NULL
  ORDER BY id
  LIMIT 1000
);
```
Repeat it until it reports `UPDATE 0`. Each run takes small, short locks, and `WHERE ... location IS NULL` means you can **stop and resume** safely. In production, a script or a scheduled job usually runs the loop.

### Verify before step 5
```sql
SELECT
  COUNT(*) FILTER (WHERE lat IS NOT NULL AND location IS NULL) AS unmigrated,
  COUNT(*) FILTER (WHERE location IS NOT NULL AND (location[0] <> lng OR location[1] <> lat)) AS mismatched
FROM posts;
```
**Expected output:**
```
 unmigrated | mismatched
------------+------------
          0 |          0
(1 row)
```
Both must be **zero**.

### Step 5: the final schema migration
```js
exports.up = (pgm) => {
  pgm.sql(`ALTER TABLE posts DROP COLUMN lat, DROP COLUMN lng;`);
};
exports.down = (pgm) => {
  pgm.sql(`
    ALTER TABLE posts ADD COLUMN lat DOUBLE PRECISION, ADD COLUMN lng DOUBLE PRECISION;
    UPDATE posts SET lng = location[0], lat = location[1] WHERE location IS NOT NULL;
  `);
};
```
The `down` here **restores the data** from `location`, which is why you keep the new column until you're sure.

### Rules of thumb
| Rule | Why |
|---|---|
| **Separate files** for schema and data work | Different speed and different risk |
| **Add first, remove last** | Nothing is lost if you stop midway |
| **Batch** big updates | Short locks and easy to resume |
| **Verify with counts** before dropping | Proof, not hope |
| **Back up** before the contract step (topic 136) | The last real undo |
| Small tables can skip the batching | A 1,000-row table updates in milliseconds |

> ⚠️ **Warning:** Skipping the dual-write step brings back the missed-row race. If you can stop the app briefly, a maintenance window is a simpler alternative.

> ⚠️ **Warning:** On a small hobby project, the full five steps may be overkill. Scale the process to the stakes.

> 🏆 **Golden Rule:** **Expand, backfill, switch, contract.** Add the new structure first, move the data safely, and delete the old structure last.







## 🗂️ 196. Creating a Posts Table

**What it does:** Builds the **starting point** for the data-migration story: a `posts` table that stores location as two columns, `lat` and `lng`, filled with sample rows.
**Why it is used:** You need real rows in the old shape before you can migrate them.
**When to use it:** Before practicing the five steps from topic 195.

**Analogy:** The **old shelves, fully stocked**, before anyone starts moving books.

### A note on topic 192
Topic 192 already made a `posts` table. The course builds it with `lat` and `lng` in one step, but in a real project you **never edit a migration that has run**, so we add the coordinates in a **new** migration (topic 186).

### Generate the migration
```bash
npm run migrate create add-post-coordinates
```
**Output (shape):**
```
Created migration -- ...\migrations\1796861000000_add-post-coordinates.js
```

### Write it
```js
exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE posts
      ADD COLUMN lat DOUBLE PRECISION,
      ADD COLUMN lng DOUBLE PRECISION,
      ADD CONSTRAINT posts_lat_range CHECK (lat BETWEEN -90 AND 90),
      ADD CONSTRAINT posts_lng_range CHECK (lng BETWEEN -180 AND 180),
      ADD CONSTRAINT posts_location_both_or_neither CHECK ((lat IS NULL) = (lng IS NULL));
  `);
};

exports.down = (pgm) => {
  pgm.sql(`ALTER TABLE posts DROP COLUMN lat, DROP COLUMN lng;`);
};
```
The `down` removes the checks too, because they depend on the columns. The checks are the same ones from topic 130.

### Apply it
```bash
npm run migrate up
```
**Output (shape):**
```
### MIGRATION 1796861000000_add-post-coordinates (UP) ###
ALTER TABLE posts ...
Migrations complete!
```

### Load the sample rows
Seed data is **not** part of a migration. Insert it by hand in `psql`, connected to `migration_demo`:
```sql
TRUNCATE posts RESTART IDENTITY;

INSERT INTO users (username) VALUES ('monahan93') ON CONFLICT (username) DO NOTHING;

INSERT INTO posts (url, caption, lat, lng, user_id)
SELECT 'http://' || n || '.jpg', 'Post ' || n, lat, lng,
       (SELECT id FROM users WHERE username = 'monahan93')
FROM (VALUES (1, 35.68, 139.69), (2, 48.86, 2.35), (3, NULL::numeric, NULL::numeric)) AS t(n, lat, lng);

SELECT id, caption, lat, lng FROM posts ORDER BY id;
```
**Output:**
```
TRUNCATE TABLE
INSERT 0 1
INSERT 0 3
 id | caption |  lat  |  lng
----+---------+-------+--------
  1 | Post 1  | 35.68 | 139.69
  2 | Post 2  | 48.86 |   2.35
  3 | Post 3  |       |
(3 rows)
```
(The first `INSERT` shows `INSERT 0 0` if the user already existed.)

### Prove the checks work
```sql
INSERT INTO posts (url, lat, lng, user_id) VALUES ('http://bad.jpg', 95, 0, 1);
```
**Output:**
```
ERROR:  new row for relation "posts" violates check constraint "posts_lat_range"
```

### Ready for the next step
You now have the old shape, `lat` and `lng`, with three rows (one with no location). Next you'd run **step 1** of topic 195: add the `location` column in a schema migration.

### Clean up when you're done with the project
```sql
DROP DATABASE migration_demo;
```
Run it from a different database, such as `postgres` (topic 136).

> ⚠️ **Warning:** `TRUNCATE posts` removes every row in the practice table. Don't run it on data you care about.

> ⚠️ **Warning:** Keep seed rows out of migration files. A migration runs on **every** database, including production.

> 🏆 **Golden Rule:** **A migration changes structure, and seed data goes in separately.** Add columns in a new migration, and never edit one that has already run.





## 🌐 197. A Small Web Server

**What it does:** A tiny **Express** server that reads and writes `posts` through the `pg` driver. It stands in for your real app, which keeps **writing to the database while you migrate**.
**Why it is used:** A data migration is only risky if something else is using the table. A running server lets you see the problem (topic 194) and the fix.
**When to use it:** As the test bench for topics 198 to 200.

**Analogy:** A **shop that stays open** while you rebuild the shelves behind the counter.

### Install
```bash
npm install express
```
`pg` and `dotenv` are already installed (topic 189).

### `server.js`
```js
require("dotenv").config();
const express = require("express");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(express.json());

app.get("/posts", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, url, caption, lat, lng FROM posts ORDER BY id"
  );
  res.json(rows);
});

app.post("/posts", async (req, res) => {
  const { url, caption, lat, lng, userId } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO posts (url, caption, lat, lng, user_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [url, caption, lat, lng, userId]
  );
  res.status(201).json(rows[0]);
});

app.listen(3005, () => console.log("Listening on port 3005"));
```
| Piece | Job |
|---|---|
| `Pool` | Reuses database connections |
| `$1`, `$2`, ... | **Parameters**, so user input is never pasted into the SQL (stops SQL injection) |
| `RETURNING id` | Sends back the new row's id (topic 26) |

### Run it
```bash
node server.js
```
**Output:**
```
Listening on port 3005
```
Leave this terminal running.

### Test it (in a second terminal)
**macOS or Linux:**
```bash
curl -X POST http://localhost:3005/posts -H "Content-Type: application/json" \
  -d '{"url":"http://4.jpg","caption":"Post 4","lat":40.71,"lng":-74.01,"userId":1}'
```
**Windows PowerShell:**
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3005/posts -ContentType "application/json" `
  -Body '{"url":"http://4.jpg","caption":"Post 4","lat":40.71,"lng":-74.01,"userId":1}'
```
**Output:**
```
{"id":5}
```
```bash
curl http://localhost:3005/posts
```
**Output (formatted for readability):**
```
[
  {"id":1,"url":"http://1.jpg","caption":"Post 1","lat":35.68,"lng":139.69},
  {"id":2,"url":"http://2.jpg","caption":"Post 2","lat":48.86,"lng":2.35},
  {"id":3,"url":"http://3.jpg","caption":"Post 3","lat":null,"lng":null},
  {"id":5,"url":"http://4.jpg","caption":"Post 4","lat":40.71,"lng":-74.01}
]
```
(On PowerShell use `curl.exe` or `Invoke-RestMethod`, because plain `curl` is an alias for a different command.)

### Keep in mind
| Note | Detail |
|---|---|
| No validation | A real app validates input first (Zod, topic 62) |
| Express 5 | Forwards errors from `async` handlers to its error handler. In Express 4, wrap handlers in `try/catch` |
| Port `3005` | Arbitrary. Pick any free port |

> ⚠️ **Warning:** **Never build SQL by gluing strings.** Always pass values as `$1`, `$2` parameters.

> ⚠️ **Warning:** This server is for learning. It has no login, so don't expose it to the internet.

> 🏆 **Golden Rule:** **A migration test needs traffic.** Keep a server running that writes to the table you're changing.






## ➕ 198. Adding the Loc Column

**What it does:** The **first step** of the safe pattern from topic 195 (**expand**): add a new nullable `loc` column next to `lat` and `lng`, **without** touching the existing code.
**Why it is used:** Adding a column is a small, fast, reversible change that old code **doesn't notice**.
**When to use it:** The first step of any column move.

**Analogy:** Building a **new shelf beside the old one**, before any book moves.

### Generate and write the migration
```bash
npm run migrate create add-loc-column
```
```js
exports.up = (pgm) => {
  pgm.sql(`
    SET LOCAL lock_timeout = '3s';
    ALTER TABLE posts ADD COLUMN loc POINT;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`ALTER TABLE posts DROP COLUMN loc;`);
};
```
| Piece | Why |
|---|---|
| `POINT` | Stores `(x, y)`. We use `(lng, lat)` |
| **Nullable, no default** | Only the catalog changes, so no table rewrite and it's instant |
| `SET LOCAL lock_timeout` | If a long transaction blocks the `ALTER`, give up after 3 seconds instead of making everyone wait (topic 200) |
| `down` | Drops only `loc`, so `lat` and `lng` keep all the data |

### Apply it
```bash
npm run migrate up
```
**Output (shape):**
```
### MIGRATION 1796861100000_add-loc-column (UP) ###
...
Migrations complete!
```
```sql
\d posts
```
**Output (the new line):**
```
 loc        | point                    |           |          |
```

### The server is still running, and still works
It knows nothing about `loc`, so this **old-style request** succeeds:
```bash
curl -X POST http://localhost:3005/posts -H "Content-Type: application/json" \
  -d '{"url":"http://5.jpg","caption":"Post 5","lat":51.50,"lng":-0.12,"userId":1}'
```
**Output:**
```
{"id":6}
```
```sql
SELECT id, lat, lng, loc FROM posts ORDER BY id;
```
**Output:**
```
 id |  lat  |  lng   | loc
----+-------+--------+-----
  1 | 35.68 | 139.69 |
  2 | 48.86 |   2.35 |
  3 |       |        |
  5 | 40.71 | -74.01 |
  6 | 51.50 |  -0.12 |
(5 rows)
```
`loc` is empty everywhere. That's expected, because no code writes it yet (topic 199), and no old rows have been copied (topic 201).

> ⚠️ **Warning:** `ALTER TABLE` needs a brief **exclusive lock**. On a busy table it can queue behind a long transaction, so keep the `lock_timeout`.

> ⚠️ **Warning:** Don't add `NOT NULL` yet. The old rows are empty, and the add would fail (topic 98).

> 🏆 **Golden Rule:** **Expand first.** Add the new column as nullable, and change nothing else.






## ✍️ 199. Writing Values to Both Columns

**What it does:** The **dual-write** step: change the server so every new post fills **both** the old columns (`lat`, `lng`) **and** the new one (`loc`).
**Why it is used:** It closes the race from topic 194. After this deploy, **no new row** is born without `loc`, so the backfill only has old rows to fix.
**When to use it:** Right after adding the new column, and before backfilling.

**Analogy:** Putting **every new book on both shelves** while you slowly move the old ones across.

### Change the insert in `server.js`
```js
app.post("/posts", async (req, res) => {
  const { url, caption, lat, lng, userId } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO posts (url, caption, lat, lng, loc, user_id)
     VALUES ($1, $2, $3::float8, $4::float8, POINT($4::float8, $3::float8), $5)
     RETURNING id`,
    [url, caption, lat, lng, userId]
  );
  res.status(201).json(rows[0]);
});
```
| Piece | Why |
|---|---|
| `POINT($4, $3)` | **Longitude first, then latitude** (x, y) |
| `::float8` casts | Tell Postgres the parameter types, so the reuse is unambiguous |
| A missing location | `POINT(NULL, NULL)` is `NULL`, so posts without coordinates still work |

Restart the server (`Ctrl + C`, then `node server.js`).

### Test it
```bash
curl -X POST http://localhost:3005/posts -H "Content-Type: application/json" \
  -d '{"url":"http://6.jpg","caption":"Post 6","lat":34.05,"lng":-118.24,"userId":1}'
```
**Output:**
```
{"id":7}
```
```sql
SELECT id, lat, lng, loc FROM posts ORDER BY id;
```
**Output:**
```
 id |  lat  |  lng   |      loc
----+-------+--------+----------------
  1 | 35.68 | 139.69 |
  2 | 48.86 |   2.35 |
  3 |       |        |
  5 | 40.71 | -74.01 |
  6 | 51.50 |  -0.12 |
  7 | 34.05 | -118.24 | (-118.24,34.05)
(6 rows)
```
Row 7 has **both**. Rows 1, 2, 5, and 6 still need the backfill (they were written before the dual-write), and row 3 has no location at all.

### Count what's left to backfill
```sql
SELECT COUNT(*) AS to_backfill FROM posts WHERE lat IS NOT NULL AND loc IS NULL;
```
**Output:**
```
 to_backfill
-------------
           4
(1 row)
```
This number **only goes down** from now on, because no new row can be added to it.

### Stage by stage
| Who | Writes `lat`, `lng` | Writes `loc` |
|---|---|---|
| Old server code | ✅ | ❌ |
| **New server code (this step)** | ✅ | ✅ |
| Backfill (topic 201) | | ✅ for old rows |

During a real deploy, **old and new servers run side by side** for a while. Rows from the old servers still arrive without `loc`, which is why the backfill uses `WHERE loc IS NULL`, and runs **after** the old servers are gone.

> ⚠️ **Warning:** **Don't skip updates.** If your app also edits coordinates, change that `UPDATE` to write both columns too.

> ⚠️ **Warning:** `POINT(lng, lat)` is easy to flip. Test with a known place, as above (Los Angeles has a negative longitude).

> 🏆 **Golden Rule:** **Dual-write before you backfill.** New rows fill both columns, so the backfill only chases old ones.






## 🔐 200. Transaction Locks

**What it does:** Explains how transactions **lock** rows and tables, who has to **wait**, and how that affects your migration and your running app.
**Why it is used:** A migration holds locks until it commits. If it holds them for too long, **the app stalls**.
**When to use it:** Before running any migration or bulk update on a live table.

**Analogy:** A **"being edited" sign** on a file. Others can still read it, but anyone who wants to edit it must wait until the sign comes down.

### The key rules
| Action | Can it wait? |
|---|---|
| `SELECT` | ❌ **Never waits** for writers (it reads the older version, topic 143) |
| `INSERT` of new rows | ❌ Doesn't wait on other transactions' updates |
| `UPDATE` or `DELETE` of a row **another open transaction already changed** | ✅ **Waits** until that transaction ends |
| `ALTER TABLE`, `DROP`, `TRUNCATE` | ✅ Needs an **exclusive** table lock, and **blocks everything** |

Locks last until the transaction ends (`COMMIT` or `ROLLBACK`), not until the statement ends (topics 180 to 184).

### See it with two `psql` windows
Both connect to `migration_demo`. Row 1 is untouched, so we don't change data permanently.

**Window 1:** start a backfill-style update and **don't finish**:
```sql
BEGIN;
UPDATE posts SET loc = POINT(lng, lat) WHERE id = 1;
```
**Window 2:** reading works fine:
```sql
SELECT id, loc FROM posts WHERE id = 1;
```
**Output:**
```
 id | loc
----+-----
  1 |
(1 row)
```
It sees the **old** value, with no waiting. Now try to change the **same row**:
```sql
UPDATE posts SET caption = caption WHERE id = 1;
```
**Nothing comes back.** The command is **waiting**. (`caption = caption` changes nothing, but it still needs the row lock.)

**Window 1:** find out who is waiting:
```sql
SELECT pid, state, wait_event_type, wait_event,
       pg_blocking_pids(pid) AS blocked_by,
       LEFT(query, 38) AS query
FROM pg_stat_activity
WHERE datname = 'migration_demo' AND pid <> pg_backend_pid();
```
**Output (the pids differ):**
```
  pid  | state  | wait_event_type |  wait_event   | blocked_by |                 query
-------+--------+-----------------+---------------+------------+----------------------------------------
 51002 | active | Lock            | transactionid | {50877}    | UPDATE posts SET caption = caption WHE
(1 row)
```
Window 2 is blocked by Window 1's transaction. **Window 1:** release it:
```sql
ROLLBACK;
```
**Window 2** finishes immediately:
```
UPDATE 1
```
The row was unchanged, because `ROLLBACK` threw away the `loc` update.

### Don't wait forever
```sql
SET lock_timeout = '2s';
UPDATE posts SET caption = caption WHERE id = 1;
```
**Output (while another window holds the lock):**
```
ERROR:  canceling statement due to lock timeout
```
| Setting | Stops |
|---|---|
| `lock_timeout` | Waiting too long to **get** a lock |
| `statement_timeout` | A statement that **runs** too long |
| `idle_in_transaction_session_timeout` | A transaction left open and idle (topic 183) |

### What this means for the migration
| Situation | Effect |
|---|---|
| One giant `UPDATE` that fills `loc` for every row | Locks **every** row until it commits. Any app update to those rows waits |
| New rows inserted by the app | **Not blocked**, because they're different rows |
| `node-pg-migrate` runs each migration **in one transaction** | The locks last until the whole migration ends |
| **Batches** (topic 195) | Each batch commits quickly, and locks are short |

To commit between batches, a migration can opt out of the wrapping transaction with `pgm.noTransaction()` and run its own loop. Use it carefully, because a failure midway no longer rolls everything back.

### A table lock can freeze the whole app
`ALTER TABLE` needs an **exclusive** lock. If a long transaction is already using the table, the `ALTER` **waits in line**, and every later query queues **behind it**. A 3-second `lock_timeout` (topic 198) stops this from becoming an outage.

### Deadlocks
Two transactions each waiting for a row the other holds will wait forever. Postgres notices after about a second and **cancels one**:
```
ERROR:  deadlock detected
```
**Prevent them** by touching rows in the **same order** everywhere, and by keeping transactions short.

### Reserve rows deliberately
`SELECT ... FOR UPDATE` locks the rows you read, so nobody else can change them before you do:
```sql
BEGIN;
SELECT * FROM posts WHERE id = 1 FOR UPDATE;
-- ...decide something, then UPDATE...
COMMIT;
```
Your bank-transfer transactions (topic 182) are a natural place for it.

> ⚠️ **Warning:** **A transaction that stays open holds its locks.** Keep them short, and never wait for a person or an API inside one.

> ⚠️ **Warning:** Run risky changes with `lock_timeout` set, so a stuck lock fails fast instead of stalling the app.

> ⚠️ **Warning:** Locks don't make a **wrong** change safe. They only decide who waits.

> 🏆 **Golden Rule:** **Readers don't wait for writers, but writers wait for each other, and `ALTER TABLE` waits for everyone.** Small, quick transactions keep your app moving.