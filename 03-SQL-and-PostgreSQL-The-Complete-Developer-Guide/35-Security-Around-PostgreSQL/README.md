## 💉 210. SQL Injection Exploits

**What it does:** **SQL injection** happens when user input is pasted **into the SQL text**, so an attacker can change what the query means. It's one of the most common and most damaging web vulnerabilities.
**Why it is used here:** To feel how easily it happens, so the fix in topics 205 and 206 sticks.
**When to care:** Every time code builds SQL from request data.

**Analogy:** A **form letter** with a blank: "Please give _____ to the bearer." If someone writes "all the money, and also the keys to the vault," the clerk reads it as part of the instructions.

### Set up a victim (practice only)
```sql
\c social_api
TRUNCATE users RESTART IDENTITY;
INSERT INTO users (username) VALUES ('monahan93'), ('pferrer'), ('si93onis');
```
**Output:**
```
TRUNCATE TABLE
INSERT 0 3
```
Create `src/repos/user-repo.js`, **unsafe on purpose**:
```js
const pool = require("../pool");

// UNSAFE ON PURPOSE. Never write SQL like this.
async function findByIdUnsafe(id) {
  const { rows } = await pool.query(
    `SELECT id, username, bio FROM users WHERE id = ${id}`
  );
  return rows;
}

module.exports = { findByIdUnsafe };
```
Add a **temporary** route in `src/app.js`, above the error handler (delete it after this topic):
```js
const UserRepo = require("./repos/user-repo");

app.get("/unsafe/users/:id", async (req, res) => {
  res.json(await UserRepo.findByIdUnsafe(req.params.id));
});
```

### Normal use
```bash
curl http://localhost:3005/unsafe/users/1
```
**Output:**
```
[{"id":1,"username":"monahan93","bio":null}]
```

### Attack 1: read every row
```bash
curl "http://localhost:3005/unsafe/users/1%20OR%201=1"
```
(`%20` is a space in a URL.)
**Output:**
```
[{"id":1,"username":"monahan93","bio":null},{"id":2,"username":"pferrer","bio":null},{"id":3,"username":"si93onis","bio":null}]
```
The SQL that actually ran:
```sql
SELECT id, username, bio FROM users WHERE id = 1 OR 1=1
```
`OR 1=1` is always true, so the `WHERE` stopped filtering.

### Attack 2: run a second statement
```bash
curl "http://localhost:3005/unsafe/users/1;%20UPDATE%20users%20SET%20bio%20=%20'hacked'"
```
The response may be empty or odd, but check the database:
```sql
SELECT id, bio FROM users ORDER BY id;
```
**Output:**
```
 id |  bio
----+--------
  1 | hacked
  2 | hacked
  3 | hacked
(3 rows)
```
`pg` allows several statements in one string when you pass no parameters, so the attacker's `UPDATE` ran on **every row**. Restore your data:
```sql
UPDATE users SET bio = NULL;
```

### What attackers can do
| Goal | How |
|---|---|
| **Read** data they shouldn't | Make the `WHERE` always true, or `UNION` in another table |
| **Change or delete** data | A stacked statement, as above |
| **Log in without a password** | Break out of `WHERE username = '...' AND password = '...'` |
| **Reach other tables** | Anything the database user is allowed to touch |

### Why `Number(id)` in topic 203 blocked this
That route converted `id` to a number first, so `1 OR 1=1` became `NaN` and was rejected. Validation is a good **extra layer**, but it isn't the fix. One missed check, one text column, and you're exposed.

> ⚠️ **Warning:** **Never** put request data inside a SQL string, whether with `+`, template literals, or `format()`.

> ⚠️ **Warning:** Delete the `/unsafe` route and `findByIdUnsafe` now. A vulnerable route left in the code is a real vulnerability.

> 🏆 **Golden Rule:** **If input becomes part of the SQL text, the input can become SQL.** The fix keeps them separate (topic 205).


## 🛡️ 211. Handling SQL Injection with Prepared Statements

**What it does:** A **prepared statement** (also called a **parameterized query**) sends the **SQL text** and the **values** to Postgres **separately**. The values can only ever be data, never SQL.
**Why it is used:** It makes the attack from topic 204 impossible, because Postgres has already parsed the query **before** the values arrive.
**When to use it:** Always, for every value that comes from outside your code.

**Analogy:** A **form with labeled boxes**. The wording is printed in advance, and whatever the person writes goes **only** in the box, never into the instructions.

### Try it in `psql` first
```sql
PREPARE find_user (integer) AS
  SELECT id, username FROM users WHERE id = $1;

EXECUTE find_user(1);
```
**Output:**
```
PREPARE
 id | username
----+-----------
  1 | monahan93
(1 row)
```
**Now the attack:**
```sql
EXECUTE find_user('1 OR 1=1');
```
**Output:**
```
ERROR:  invalid input syntax for type integer: "1 OR 1=1"
```
Postgres treated the whole string as **one integer value**, and it isn't one. It was never parsed as SQL. Clean up:
```sql
DEALLOCATE find_user;
```
(Prepared statements last only for your session.)

### The same thing in Node
```js
async function findById(id) {
  const { rows } = await pool.query(
    "SELECT id, username, bio FROM users WHERE id = $1",
    [id]
  );
  return rows;
}
```
Replace `findByIdUnsafe` in `user-repo.js` with this, and update the route to call it. Repeat the attack:
```bash
curl "http://localhost:3005/unsafe/users/1%20OR%201=1"
```
**Output:**
```
{"error":"Something went wrong"}
```
(The server log shows `invalid input syntax for type integer: "1 OR 1=1"`.) A real route would return `400` after validating the id.

### What happens on the wire
| Step | Message | Contains |
|---|---|---|
| 1. **Parse** | `SELECT ... WHERE id = $1` | The SQL **only** |
| 2. **Bind** | `['1 OR 1=1']` | The values **only** |
| 3. **Execute** | Run it | |

The attacker's text arrives in step 2, **after** the query's shape is fixed.

### Stacked statements are refused too
```js
await pool.query("SELECT 1; SELECT 2", ["x"]);
```
**Output:**
```
error: cannot insert multiple commands into a prepared statement
```

### Named prepared statements (a speed bonus)
```js
await pool.query({
  name: "find-user-by-id",
  text: "SELECT id, username, bio FROM users WHERE id = $1",
  values: [id],
});
```
With a `name`, each connection parses the query **once** and reuses it. Don't use names with a pooler in **transaction mode** (such as PgBouncer) unless it supports them.

### Quick rules
| Do | Don't |
|---|---|
| `pool.query("... $1", [value])` | `pool.query(`... ${value}`)` |
| One `$n` per value | Build the string and then "clean" it |
| Let Postgres convert types | Convert types by hand with regexes |

> ⚠️ **Warning:** Parameters replace **values**, not names. You can't write `FROM $1` or `ORDER BY $1` (topic 206).

> ⚠️ **Warning:** The `$1` goes **without quotes**. Writing `'$1'` makes it a literal string, not a parameter.

> 🏆 **Golden Rule:** **SQL text and values travel separately.** That one habit removes the whole class of attack.




## 🔒 212. Preventing SQL Injection

**What it does:** A checklist for staying safe, including the cases that **parameters can't cover**: column names, sort order, `LIKE`, lists, and the permissions your app's database user has.
**Why it is used:** Parameters fix values. Real apps also need dynamic sorting, searching, and filtering.
**When to use it:** Review it before shipping any endpoint that reaches the database.

**Analogy:** Locking the door is step one. You also **limit which rooms each key opens**, so one stolen key can't empty the building.

### The cases parameters can't handle
| Need | Safe approach |
|---|---|
| **Column or table name** | A **whitelist** in your code, never the user's text |
| **`ASC` or `DESC`** | `dir === "desc" ? "DESC" : "ASC"` |
| **`LIKE` search** | Pass the **pattern as a value** |
| **List of ids** | `= ANY($1)` with an array |
| **A number from the URL** | Parameter, plus a type check |

**Whitelist a sort column:**
```js
const SORTABLE = { username: "username", joined: "created_at" };

async function find({ sort, dir }) {
  const column = SORTABLE[sort] ?? "id";
  const direction = dir === "desc" ? "DESC" : "ASC";
  const { rows } = await pool.query(
    `SELECT id, username FROM users ORDER BY ${column} ${direction}`
  );
  return rows;
}
```
The interpolated pieces come from **your** constants, so user input can only **pick** among them. `sort=id;DROP TABLE users` finds nothing in `SORTABLE`, so it falls back to `id`.

**`LIKE`, with the value parameterized:**
```js
const { rows } = await pool.query(
  "SELECT id, username FROM users WHERE username ILIKE $1",
  [`%${term}%`]
);
```
Characters like `%` and `_` still work as wildcards inside the value. Escape them if you want a literal match.

**A list of ids:**
```js
const { rows } = await pool.query(
  "SELECT id, username FROM users WHERE id = ANY($1::int[])",
  [[1, 2, 3]]
);
```
Postgres receives **one** array parameter, whatever its length.

### Limit what the app's database user can do
Don't run your API as `postgres` (a superuser).
```sql
CREATE ROLE app_user LOGIN PASSWORD 'choose-a-strong-password';

GRANT SELECT, INSERT, UPDATE, DELETE ON users TO app_user;
GRANT USAGE, SELECT ON SEQUENCE users_id_seq TO app_user;
```
**Output:**
```
CREATE ROLE
GRANT
GRANT
```
Now even a successful injection **can't** `DROP TABLE`, because `app_user` doesn't own the table. Run **migrations** with a separate, more powerful role.

### The prevention checklist
| # | Rule |
|---|---|
| 1 | **Every value is a parameter** (`$1`, `$2`) |
| 2 | **Names and keywords** come from a whitelist |
| 3 | **Validate** input: type, length, allowed values (topic 62) |
| 4 | The app uses a **least-privilege** database role |
| 5 | **Don't show** database error text to users (topic 68) |
| 6 | Keep libraries updated, and **review** any raw SQL in code reviews |

### With Prisma (your Next.js stack)
| Call | Safe? |
|---|---|
| `db.user.findMany({ where: { id } })` | ✅ Always parameterized |
| ``db.$queryRaw`SELECT ... WHERE id = ${id}` `` | ✅ The tagged template **turns `${}` into parameters** |
| `db.$queryRawUnsafe("... " + id)` | ❌ Plain string concatenation |

> ⚠️ **Warning:** Escaping quotes by hand (`value.replace("'", "''")`) is **not** a defense. Attackers know the edge cases, and parameters remove the need.

> ⚠️ **Warning:** Whitelists must compare against **your own list**. Checking `if (column.startsWith("user"))` is not a whitelist.

> 🏆 **Golden Rule:** **Parameters for values, whitelists for names, least privilege for the account.** Three layers, each one simple.




## 📮 213. Reminder on Post Requests

**What it does:** A quick refresher on how a **`POST` request** carries data to your server, and why `req.body` is sometimes empty.
**Why it is used:** The next topics read `req.body` to create, update, and delete users, and most early bugs are "the body didn't arrive."
**When to use it:** Whenever a `POST`, `PUT`, or `PATCH` handler sees missing data.

**Analogy:** A **letter**. The envelope (URL and headers) says where it goes and what language it's in, and the page inside (body) holds the actual information.

### The parts of a request
| Part | Example | Used for |
|---|---|---|
| **Method** | `POST` | What you want to do |
| **URL** | `/users` | Which resource |
| **Query string** | `?sort=username` | Optional filters (`req.query`) |
| **Headers** | `Content-Type: application/json` | Tells the server how to read the body |
| **Body** | `{"username":"gwen20"}` | The data (`req.body`) |

### Turn on the body parser
```js
app.use(express.json());
```
This reads bodies **only when** the `Content-Type` is `application/json`. For HTML form posts, add `app.use(express.urlencoded({ extended: true }))`.

### An echo route to experiment with
Add it to `src/app.js` temporarily:
```js
app.post("/echo", (req, res) => {
  res.json({ body: req.body ?? null });
});
```
**With the right header:**
```bash
curl -X POST http://localhost:3005/echo -H "Content-Type: application/json" -d '{"username":"abc"}'
```
**Output:**
```
{"body":{"username":"abc"}}
```
**Without it** (`curl -d` sends `application/x-www-form-urlencoded` by default):
```bash
curl -X POST http://localhost:3005/echo -d '{"username":"abc"}'
```
**Output:**
```
{"body":null}
```
In **Express 5**, `req.body` is `undefined` when nothing parsed it, so always write `req.body ?? {}`. (Express 4 gave `{}`.)

**Invalid JSON:**
```bash
curl -X POST http://localhost:3005/echo -H "Content-Type: application/json" -d '{"username":'
```
**Output:** a `400` error from the body parser, which reaches your error handler






## ➕ 214. Inserting Users

**What it does:** `POST /users` calls `UserRepo.insert`, which runs `INSERT ... RETURNING *` and sends the **saved row** back.
**Why it is used:** The database creates the `id` and timestamps, so you need them back.
**When to use it:** Any "create" action.

**Analogy:** Filling in a **registration form**. The clerk checks it, files it, and hands you your **membership card** (the saved row).

### The pieces
```js
// repo
static async insert(username, bio) {
  const { rows } = await pool.query(
    "INSERT INTO users (username, bio) VALUES ($1, $2) RETURNING *",
    [username, bio]
  );
  return toCamelCase(rows)[0];
}

// route
router.post("/users", async (req, res) => {
  const { username, bio = null } = req.body ?? {};
  if (!username) return res.status(400).json({ error: "username is required" });
  try {
    res.status(201).json(await UserRepo.insert(username, bio));
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Username already taken" });
    if (err.code === "23514") return res.status(400).json({ error: "Username is too short" });
    throw err;
  }
});
```

### Try it
```bash
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"si93onis","bio":"Hi"}'
```
**Output:**
```
{"id":3,"createdAt":"2026-12-18T10:40:00.123Z","updatedAt":"2026-12-18T10:40:00.123Z","username":"si93onis","bio":"Hi"}
```
**Failures:**
```bash
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"pferrer"}'
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"ab"}'
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{}'
```
**Output:**
```
{"error":"Username already taken"}      (409)
{"error":"Username is too short"}       (400)
{"error":"username is required"}        (400)
```
The first two reached the database and **used up ids 4 and 5** (topic 26). The third was stopped by the route, so the next new user gets id 6.

### Rules
| Rule | Why |
|---|---|
| **Pick only the fields you allow** (`username`, `bio`) | Never pass `req.body` straight into SQL, or clients could set `id` or `createdAt` |
| **Let the constraint decide uniqueness** | "Does it exist, then insert" can lose a race. `UNIQUE` can't (topic 100) |
| Map **error codes** to friendly answers | `23505` becomes `409`, `23514` becomes `400` (topic 104) |
| Return **`201`** and the new row | The client learns the new `id` |

### Variation: silently skip duplicates
```sql
INSERT INTO users (username) VALUES ($1) ON CONFLICT (username) DO NOTHING RETURNING *;
```
On a conflict it returns **no row**, so check for that.

> ⚠️ **Warning:** Check the route's validation against the database's. The route says "required," and the database says "at least 3 characters."

> ⚠️ **Warning:** A `username` over 30 characters raises `22001` (value too long). Catch it, or validate the length first.

> 🏆 **Golden Rule:** **Validate in the route, enforce in the database, and return the saved row.**





## ✏️ 215. Handling Updates

**What it does:** `PUT /users/:id` changes **only the fields the client sent**, bumps `updated_at`, and returns the updated row.
**Why it is used:** Clients rarely send every field. The `COALESCE` version in topic 206 has a flaw: it can't **clear** a field.
**When to use it:** Any "edit" action.

**Analogy:** **Correcting a form with a pen.** Cross out only what changed, and leave the rest alone.

### The flaw with `COALESCE`
```sql
bio = COALESCE($2, bio)
```
Sending `{"bio": null}` means "clear it," but `COALESCE` reads `NULL` as "not sent," so **the bio is never cleared**.

### The fix: pass a flag for each field
```js
// repo
static async update(id, fields) {
  const { rows } = await pool.query(
    `UPDATE users
     SET username = CASE WHEN $1::boolean THEN $2 ELSE username END,
         bio      = CASE WHEN $3::boolean THEN $4 ELSE bio END,
         updated_at = NOW()
     WHERE id = $5
     RETURNING *`,
    ["username" in fields, fields.username ?? null, "bio" in fields, fields.bio ?? null, id]
  );
  return toCamelCase(rows)[0];
}

// route
router.put("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const { username, bio } = req.body ?? {};
  const fields = {};
  if (username !== undefined) fields.username = username;
  if (bio !== undefined) fields.bio = bio;
  if (Object.keys(fields).length === 0)
    return res.status(400).json({ error: "Nothing to update" });

  try {
    const user = await UserRepo.update(id, fields);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Username already taken" });
    if (err.code === "23514" || err.code === "23502")
      return res.status(400).json({ error: "Invalid username" });
    throw err;
  }
});
```
`"bio" in fields` is `true` even when the value is `null`, so **sent `null` clears** and **not sent leaves it**.

### Try it
```bash
curl -X PUT http://localhost:3005/users/2 -H "Content-Type: application/json" -d '{"bio":"Photographer"}'
curl -X PUT http://localhost:3005/users/2 -H "Content-Type: application/json" -d '{"bio":null}'
```
**Output (timestamps will differ):**
```
{"id":2,"createdAt":"2026-12-18T10:30:05.456Z","updatedAt":"2026-12-18T10:45:00.789Z","username":"pferrer","bio":"Photographer"}
{"id":2,"createdAt":"2026-12-18T10:30:05.456Z","updatedAt":"2026-12-18T10:45:10.321Z","username":"pferrer","bio":null}
```
`updatedAt` moved forward, and `bio` was cleared.

**Failures:**
```bash
curl -X PUT http://localhost:3005/users/99 -H "Content-Type: application/json" -d '{"bio":"x"}'
curl -X PUT http://localhost:3005/users/2  -H "Content-Type: application/json" -d '{"username":"monahan93"}'
curl -X PUT http://localhost:3005/users/2  -H "Content-Type: application/json" -d '{}'
```
**Output:**
```
{"error":"User not found"}              (404)
{"error":"Username already taken"}      (409)
{"error":"Nothing to update"}           (400)
```

### Notes
| Topic | Detail |
|---|---|
| **`PUT` vs `PATCH`** | `PUT` should replace the **whole** record, and `PATCH` changes **part** of it. This route behaves like `PATCH`, and many APIs still call it `PUT`. Pick one and stay consistent |
| **`updated_at`** | Postgres doesn't update it for you, so the query sets it (topic 129). A trigger can do it automatically |
| **`WHERE id = $5`** | Forgetting it updates **every** row (topic 18) |
| **No row matched** | `RETURNING` gives nothing, so reply `404` |

> ⚠️ **Warning:** Only update fields you allow. Never loop over `req.body` keys and build column names from them.

> ⚠️ **Warning:** Two people editing at once means **the last write wins**. For sensitive data, add a `version` column or use `SELECT ... FOR UPDATE` (topic 200).

> 🏆 **Golden Rule:** **Distinguish "not sent" from "sent as null."** Update only what was sent, set `updated_at`, and return the new row.







## 🗑️ 216. And, Finally, Delete

**What it does:** `DELETE /users/:id` removes the row and replies **`204`** (success, no body), or **`404`** if there was nothing to delete.
**Why it is used:** It completes the CRUD set. Deleting is the riskiest action, so the details matter.
**When to use it:** Account removal, cleanup, and admin tools.

**Analogy:** **Shredding a file.** Once it's gone you can't get it back, so check twice.

### The pieces
```js
// repo: RETURNING lets you see what was removed
static async delete(id) {
  const { rows } = await pool.query("DELETE FROM users WHERE id = $1 RETURNING *", [id]);
  return toCamelCase(rows)[0];
}

// route
router.delete("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  try {
    const deleted = await UserRepo.delete(id);
    if (!deleted) return res.status(404).json({ error: "User not found" });
    res.status(204).end();
  } catch (err) {
    if (err.code === "23503")
      return res.status(409).json({ error: "User still has related records" });
    throw err;
  }
});
```
`RETURNING *` lets you log the removed user, or return it with `200` instead of `204`.

### Try it
```bash
curl -i -X DELETE http://localhost:3005/users/3
curl http://localhost:3005/users/3
curl -X DELETE http://localhost:3005/users/3
curl http://localhost:3005/users
```
**Output (headers trimmed, timestamps will differ):**
```
HTTP/1.1 204 No Content
{"error":"User not found"}                                   (404)
{"error":"User not found"}                                   (404)
[{"id":1,...,"username":"monahan93"...},{"id":2,...,"username":"pferrer"...}]
```
The second delete finds nothing, so it's a `404`. The list shows only ids 1 and 2, with 3 gone.

### What about related rows?
It depends on the foreign key's `ON DELETE` rule (topics 32 to 34):

| Rule on `posts.user_id` | Deleting a user who has posts |
|---|---|
| `ON DELETE CASCADE` | The posts are **deleted too** |
| `ON DELETE SET NULL` | The posts stay, with no owner |
| No rule (`NO ACTION`) | **Error `23503`**, which the route turns into `409` |

### Soft delete: mark, don't remove
Many apps hide rows instead of deleting them, so they can be restored:
```sql
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;

UPDATE users SET deleted_at = NOW() WHERE id = $1;      -- "delete"
SELECT * FROM users WHERE deleted_at IS NULL;            -- every read must filter
```
| | Hard delete | Soft delete |
|---|---|---|
| Recoverable | ❌ (backup only) | ✅ |
| Every query needs `WHERE deleted_at IS NULL` | No | **Yes** |
| Unique usernames | Freed immediately | Still taken, unless the index is partial |
| Privacy rules (such as erasure requests) | Simple | May still require real deletion |

### The finished API
| Route | Repository method | SQL | Success |
|---|---|---|---|
| `GET /users` | `find`, `findByUsername` | `SELECT` | `200` |
| `GET /users/:id` | `findById` | `SELECT ... WHERE id` | `200` or `404` |
| `POST /users` | `insert` | `INSERT ... RETURNING` | `201` |
| `PUT /users/:id` | `update` | `UPDATE ... RETURNING` | `200` or `404` |
| `DELETE /users/:id` | `delete` | `DELETE ... RETURNING` | `204` or `404` |

> ⚠️ **Warning:** **`DELETE` without `WHERE` removes every row.** Always include `WHERE id = $1` (topic 19).

> ⚠️ **Warning:** Anyone who can call this route can delete any user. Add login and permission checks before going live.

> ⚠️ **Warning:** A cascade can remove **a lot** (posts, comments, likes). Test it on practice data first (topic 35).

> 🏆 **Golden Rule:** **Delete by id, reply `204` or `404`, and know your cascade rules.** Prefer a soft delete when you may need to undo it.