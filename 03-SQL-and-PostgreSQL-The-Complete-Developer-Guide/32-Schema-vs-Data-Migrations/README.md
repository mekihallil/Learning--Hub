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