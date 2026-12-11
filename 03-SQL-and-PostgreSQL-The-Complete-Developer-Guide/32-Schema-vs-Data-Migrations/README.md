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