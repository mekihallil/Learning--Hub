## 🗄️ 204. The Repository Pattern

**What it does:** A **repository** is one file that owns **all the SQL for one table**. Routes call it (`UserRepo.findById(5)`) and never write SQL themselves.
**Why it is used:** SQL scattered through routes is hard to find, repeat, and change. One place per table fixes that.
**When to use it:** Any app with more than a couple of queries.

**Analogy:** A **librarian**. You ask for "book 5," and you don't care which shelf it's on.

### The flow
```
Route (HTTP)  →  Repository (SQL)  →  Pool  →  PostgreSQL
```

### Before and after
```js
// Before: SQL inside the route (topic 203)
const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [id]);

// After: the route asks the repository
const user = await UserRepo.findById(id);
```

### What each layer does
| Layer | Knows about | Never does |
|---|---|---|
| **Route** | URLs, status codes, input checks | Write SQL |
| **Repository** | SQL, rows | Touch `req` or `res` |
| **Pool** | The connection | Business logic |

### Folder
```
src/
├── repos/user-repo.js
├── routes/users.js
└── pool.js
```

> ⚠️ **Warning:** A repository **only holds queries**. Keep HTTP details (`req`, `res`) out of it.

> ⚠️ **Warning:** ORMs like **Prisma** already work this way (`db.user.findMany()`), so with Prisma you don't need to write one yourself.

> 🏆 **Golden Rule:** **One table, one repository.** Change a query in one place, and every route benefits.




## 🧱 205. Creating a Repository

**What it does:** Builds `UserRepo` with one method per query, using the `pg` pool.
**Why it is used:** Each method has a clear name, so routes read like plain English.
**When to use it:** After you've written the SQL in routes (topic 203), as a refactor.

**Analogy:** A **menu**. Each dish (method) has a name, and the kitchen details stay hidden.

### `src/repos/user-repo.js`
```js
const pool = require("../pool");

class UserRepo {
  static async find() {
    const { rows } = await pool.query("SELECT * FROM users ORDER BY id");
    return rows;
  }

  static async findById(id) {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0];
  }

  static async insert(username, bio) {
    const { rows } = await pool.query(
      "INSERT INTO users (username, bio) VALUES ($1, $2) RETURNING *",
      [username, bio]
    );
    return rows[0];
  }

  static async update(id, username, bio) {
    const { rows } = await pool.query(
      `UPDATE users
       SET username = COALESCE($1, username),
           bio = COALESCE($2, bio),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [username, bio, id]
    );
    return rows[0];
  }

  static async delete(id) {
    const { rowCount } = await pool.query("DELETE FROM users WHERE id = $1", [id]);
    return rowCount > 0;
  }
}

module.exports = UserRepo;
```

### The pattern
| Method | Returns |
|---|---|
| `find()` | An array of users |
| `findById(id)` | One user, or `undefined` |
| `insert(...)`, `update(...)` | The saved row (`RETURNING *`, topic 26) |
| `delete(id)` | `true` or `false` |

`static` means you call `UserRepo.find()` without creating an object. A plain module of functions works just as well.

> ⚠️ **Warning:** `SELECT *` and `RETURNING *` return **every column**, including ones you may not want to send to clients later.

> ⚠️ **Warning:** Always pass values as `$1`, `$2` **parameters**, never glued into the SQL string (topic 197).

> 🏆 **Golden Rule:** **Name each method for what it does**, and return plain data, never `req` or `res`.








## 🔌 206. Accessing the API

**What it does:** Rewrites the router to **call the repository**, then tests it with `curl`.
**Why it is used:** It proves the refactor works end to end, and it shows the response shape (which has a surprise, topic 207).
**When to use it:** Right after creating the repository.

**Analogy:** Swapping the **kitchen** while the **waiters** keep taking the same orders.

### `src/routes/users.js`
```js
const express = require("express");
const UserRepo = require("../repos/user-repo");

const router = express.Router();

router.get("/users", async (req, res) => {
  res.json(await UserRepo.find());
});

router.get("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const user = await UserRepo.findById(id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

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

router.put("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const { username = null, bio = null } = req.body ?? {};
  const user = await UserRepo.update(id, username, bio);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

router.delete("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const deleted = await UserRepo.delete(id);
  if (!deleted) return res.status(404).json({ error: "User not found" });
  res.status(204).end();
});

module.exports = router;
```
The routes now contain **no SQL**. `app.js` and `index.js` stay as they were.

### Start fresh data
```sql
TRUNCATE users RESTART IDENTITY;
```
**Output:**
```
TRUNCATE TABLE
```
Run the server (`npm run dev`), then:
```bash
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"monahan93","bio":"Hello"}'
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"pferrer"}'
curl http://localhost:3005/users
```
**Output (formatted, and your timestamps will differ):**
```
[
  {"id":1,"created_at":"2026-12-18T10:30:00.123Z","updated_at":"2026-12-18T10:30:00.123Z","username":"monahan93","bio":"Hello"},
  {"id":2,"created_at":"2026-12-18T10:30:05.456Z","updated_at":"2026-12-18T10:30:05.456Z","username":"pferrer","bio":null}
]
```
Everything works. But look at the keys: `created_at` and `updated_at` (topic 207).

> ⚠️ **Warning:** On Windows PowerShell, use `curl.exe` instead of `curl`.

> ⚠️ **Warning:** `PUT` with neither field sends two `NULL`s, so `COALESCE` keeps the old values and only `updated_at` changes.

> 🏆 **Golden Rule:** **After a refactor, the API's behavior must not change.** Test every route again.






## 🔠 207. Casing Issues

**What it does:** Explains the **mismatch** between the database's `snake_case` (`created_at`) and JavaScript's `camelCase` (`createdAt`).
**Why it is used:** The mismatch is silent. The query works, the JSON is valid, and your frontend quietly reads `undefined`.
**When to use it:** Any time rows go from Postgres to JavaScript.

**Analogy:** Two people using **different spellings** of the same word. They don't disagree, but searching one spelling never finds the other.

### See the bug
```bash
node -e "fetch('http://localhost:3005/users/1').then(r=>r.json()).then(u=>console.log(u.createdAt, u.created_at))"
```
**Output:**
```
undefined 2026-12-18T10:30:00.123Z
```
`user.createdAt` is `undefined`. The API sent `created_at`.

### Why it happens
| Place | Convention | Why |
|---|---|---|
| **PostgreSQL** | `snake_case` | Unquoted names fold to lowercase (topic 4) |
| **JavaScript** | `camelCase` | The language's style |

The `pg` driver returns column names **exactly as the database has them**.

### Options
| Option | Verdict |
|---|---|
| Name columns `"createdAt"` in the database | ❌ Needs double quotes in every query (topic 4) |
| Alias each column: `created_at AS "createdAt"` | ⚠️ Repetitive, and easy to forget |
| **Convert rows in the repository** | ✅ One helper, used everywhere (topic 208) |
| Use an ORM (Prisma maps names for you) | ✅ If you already use one |
| Use `snake_case` in JavaScript too | ⚠️ Works, but fights the language style |

> ⚠️ **Warning:** Other mismatches exist too. `pg` returns `COUNT(*)` and `bigint` as **strings**, and timestamps as `Date` objects (JSON turns them into ISO strings).

> ⚠️ **Warning:** Decide the convention **once**, in one layer, so the rest of the app never thinks about it.

> 🏆 **Golden Rule:** **The database speaks `snake_case`, JavaScript speaks `camelCase`, and the repository translates.**







## 🔧 208. Fixing Casing

**What it does:** Adds a small `toCamelCase` helper that renames every row's keys, and uses it inside the repository.
**Why it is used:** The fix lives in **one place**. Routes and the frontend never see `snake_case`.
**When to use it:** Whenever you use plain `pg` (not an ORM).

**Analogy:** A **translator at the border**. Everything crossing from the database is converted once.

### `src/repos/utils/to-camel-case.js`
```js
module.exports = (rows) =>
  rows.map((row) => {
    const converted = {};
    for (const key in row) {
      const camel = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      converted[camel] = row[key];
    }
    return converted;
  });
```
Only the **keys** change. Values, including `Date` objects, stay as they are.

### Test the helper alone
```bash
node -e "const t = require('./src/repos/utils/to-camel-case'); console.log(t([{ created_at: 1, user_id: 2 }]))"
```
**Output:**
```
[ { createdAt: 1, userId: 2 } ]
```

### Use it in `user-repo.js`
```js
const pool = require("../pool");
const toCamelCase = require("./utils/to-camel-case");

class UserRepo {
  static async find() {
    const { rows } = await pool.query("SELECT * FROM users ORDER BY id");
    return toCamelCase(rows);
  }

  static async findById(id) {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return toCamelCase(rows)[0];
  }

  static async insert(username, bio) {
    const { rows } = await pool.query(
      "INSERT INTO users (username, bio) VALUES ($1, $2) RETURNING *",
      [username, bio]
    );
    return toCamelCase(rows)[0];
  }

  // update(...) also returns toCamelCase(rows)[0]
  // delete(...) is unchanged, because it returns a boolean
}
```
`toCamelCase(rows)[0]` is `undefined` when there are no rows, which the routes already treat as "not found."

### Check the fix
```bash
curl http://localhost:3005/users/1
```
**Output (your timestamps will differ):**
```
{"id":1,"createdAt":"2026-12-18T10:30:00.123Z","updatedAt":"2026-12-18T10:30:00.123Z","username":"monahan93","bio":"Hello"}
```
`createdAt` and `updatedAt` now match JavaScript style.

### Limits of this helper
| Case | Behavior |
|---|---|
| `user_id` | becomes `userId` ✅ |
| Names with digits, like `address_2` | stay as `address_2`, because the regex only matches letters |
| **Nested** objects (JSON columns) | their keys are not converted |
| `NULL` values | stay `null` ✅ |

> ⚠️ **Warning:** Going the other way (from JSON to SQL) isn't automatic. Request keys like `createdAt` must still be mapped to columns by hand.

> ⚠️ **Warning:** Libraries such as `pg-camelcase` or `camelcase-keys` handle more cases. Check their docs before replacing the helper.

> 🏆 **Golden Rule:** **Convert once, at the edge.** Every method that returns rows runs them through the helper.






## 🔎 209. Finding Particular Users

**What it does:** Looks up **one user by id** (`GET /users/:id`) and **by username** (`GET /users?username=...`), using `findById` and a new `findByUsername`.
**Why it is used:** Most screens need one specific record, not the whole table.
**When to use it:** Profile pages, login lookups, and anywhere a single user is needed.

**Analogy:** Asking the librarian for **one specific book**, either by its shelf number (id) or by its title (username).

### Add `findByUsername` to `UserRepo`
```js
static async findByUsername(username) {
  const { rows } = await pool.query(
    "SELECT * FROM users WHERE LOWER(username) = LOWER($1)",
    [username]
  );
  return toCamelCase(rows);
}
```
`LOWER` on both sides makes the match **case-insensitive** (topic 9).

### Use it in the list route
```js
router.get("/users", async (req, res) => {
  const { username } = req.query;
  const users = username
    ? await UserRepo.findByUsername(username)
    : await UserRepo.find();
  res.json(users);
});
```
The `GET /users/:id` route from topic 206 already finds one user by id.

### Try it
```bash
curl http://localhost:3005/users/2
curl "http://localhost:3005/users?username=PFERRER"
curl "http://localhost:3005/users?username=nobody"
curl http://localhost:3005/users/99
```
**Output (your timestamps will differ):**
```
{"id":2,"createdAt":"2026-12-18T10:30:05.456Z","updatedAt":"2026-12-18T10:30:05.456Z","username":"pferrer","bio":null}
[{"id":2,"createdAt":"2026-12-18T10:30:05.456Z","updatedAt":"2026-12-18T10:30:05.456Z","username":"pferrer","bio":null}]
[]
{"error":"User not found"}
```

### Which shape for which lookup?
| Lookup | Returns | If nothing matches |
|---|---|---|
| By **id** (unique) | One object | `404` |
| By **username** (unique here) | An array in this route | `[]` |

Usernames are `UNIQUE` (topic 100), so a username lookup returns at most one row. It's still an array, so the route's shape stays the same for every query.

### Make the username lookup fast
`LOWER(username)` can't use the plain unique index (topic 147). For a big table, add an expression index in a **new migration**:
```sql
CREATE INDEX users_username_lower_idx ON users (LOWER(username));
```

> ⚠️ **Warning:** An id too big for an `INTEGER` column (like `99999999999`) makes Postgres raise `out of range for type integer`. Validate the range, or catch the error, so it returns a `400`.

> ⚠️ **Warning:** Don't build a "search" with `LIKE '%' + input + '%'` from user text. `%` and `_` inside the input act as wildcards, so escape them or use parameters carefully.

> 🏆 **Golden Rule:** **Look up by the unique column, return one row or a clear "not found."** Add an index for any column you search often.