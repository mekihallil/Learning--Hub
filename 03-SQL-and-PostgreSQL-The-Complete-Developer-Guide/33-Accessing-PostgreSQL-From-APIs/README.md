## 🎯 201. Section Goal

**What it does:** Sets the goal for the next section: build a small **web API that stores its data in PostgreSQL**, with a clear structure where **routes**, **SQL**, and **migrations** each have their own place.
**Why it is used:** Until now you've typed SQL into `psql`. A real app sends SQL from code. Knowing the finished shape first makes each step easier to place.
**When to use it:** Read it once before topics 202 and 203.

**Analogy:** A **restaurant**. The waiter (route) takes the order, the kitchen (SQL) makes it, and the pantry (database) holds the ingredients. Each has one job.

### The finished shape
```
social-api/
├── migrations/               ← schema changes (topics 189 to 192)
│   └── ..._add-users-table.js
├── src/
│   ├── routes/
│   │   └── users.js          ← HTTP: what URLs exist  (topic 203)
│   ├── pool.js               ← one shared database connection pool
│   ├── app.js                ← builds the Express app
│   └── index.js              ← starts the server
├── .env                      ← DATABASE_URL (never commit it)
└── package.json
```
Later, the SQL moves out of the routes into a `repos/` folder (a **repository**: one file that owns all queries for one table), so routes never contain SQL.

### The API we're building
| Method | URL | Does | SQL idea |
|---|---|---|---|
| `GET` | `/users` | List users | `SELECT` |
| `GET` | `/users/:id` | One user | `SELECT ... WHERE id = $1` |
| `POST` | `/users` | Create | `INSERT ... RETURNING` |
| `PUT` | `/users/:id` | Update | `UPDATE ... RETURNING` |
| `DELETE` | `/users/:id` | Delete | `DELETE` |

This pattern is called **CRUD** (create, read, update, delete).

### Set up the project
```sql
CREATE DATABASE social_api;
```
**Output:**
```
CREATE DATABASE
```
```bash
mkdir social-api
cd social-api
npm init -y
npm install express pg dotenv node-pg-migrate
```
**Output (shape):**
```
Wrote to ...\social-api\package.json
added 80 packages
```
Create `.env`:
```
DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/social_api
```
Create `.gitignore`:
```
node_modules
.env
```
Edit `package.json` so `scripts` contains:
```json
{
  "scripts": {
    "migrate": "node-pg-migrate",
    "start": "node src/index.js",
    "dev": "node --watch src/index.js"
  }
}
```
`node --watch` restarts the server when a file changes (Node 18.11 or newer).

### The plan
| Topic | Step |
|---|---|
| 202 | One migration creates the `users` table |
| 203 | The users router (the five routes above) |
| Next | Move the SQL into a repository, then add tests |

> ⚠️ **Warning:** Never put your real password in a file that's committed to Git. `.env` stays local (topic 189).

> ⚠️ **Warning:** Always point `DATABASE_URL` at the **right** database. Check with `SELECT current_database();` (topic 189).

> 🏆 **Golden Rule:** **Routes handle HTTP, the repository handles SQL, and migrations handle the schema.** Keep each in its own place.




## ⚡ 202. One Fast Migration

**What it does:** Creates the `users` table with **one migration file**, applies it, and checks it. This is the whole migration workflow from topics 189 to 192, done once, quickly.
**Why it is used:** The API needs a table before it can store anything, and the table should come from a **migration**, not from typing in `psql`.
**When to use it:** The first step of any new project.

**Analogy:** Laying the **foundation** before building the house. One step, done properly.

### Generate the file
```bash
npm run migrate create add-users-table
```
**Output (the path and timestamp will differ):**
```
Created migration -- ...\social-api\migrations\1796870000000_add-users-table.js
```

### Write it
```js
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      username VARCHAR(30) NOT NULL UNIQUE,
      bio VARCHAR(400),
      CONSTRAINT users_username_length CHECK (LENGTH(username) >= 3)
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql(`DROP TABLE users;`);
};
```
If your generated file uses a different style (such as `export const up`), keep that style and paste in only the SQL.

### Apply it
```bash
npm run migrate up
```
**Output (shape):**
```
> Migrating files:
> - 1796870000000_add-users-table
### MIGRATION 1796870000000_add-users-table (UP) ###
CREATE TABLE users ( ... );
Migrations complete!
```

### Check the table
```sql
\c social_api
\d users
```
**Output:**
```
                              Table "public.users"
   Column   |           Type           | Nullable |              Default
------------+--------------------------+----------+------------------------------------
 id         | integer                  | not null | nextval('users_id_seq'::regclass)
 created_at | timestamp with time zone | not null | now()
 updated_at | timestamp with time zone | not null | now()
 username   | character varying(30)    | not null |
 bio        | character varying(400)   |          |
Indexes:
    "users_pkey" PRIMARY KEY, btree (id)
    "users_username_key" UNIQUE CONSTRAINT, btree (username)
Check constraints:
    "users_username_length" CHECK (length(username::text) >= 3)
```

### Test the undo
```bash
npm run migrate redo
```
`redo` runs `down` and then `up` again (topic 191), so you've proved **both** halves work. Confirm the table is back:
```sql
SELECT COUNT(*) FROM users;
```
**Output:**
```
 count
-------
     0
(1 row)
```

### Why "fast"
| Step | Time |
|---|---|
| Generate, write, apply | A minute |
| Same change by hand in `psql` | Also a minute, but **unrecorded** (topic 185) |

> ⚠️ **Warning:** Don't edit this file after it has run. Add a **new** migration for later changes (topic 192).

> ⚠️ **Warning:** `redo` deletes any rows in the table. Use it only on practice data.

> 🏆 **Golden Rule:** **Generate, write `up` and `down`, apply, check.** Every table starts as a migration file.





## 🛣️ 203. Building the Users Router

**What it does:** Builds an **Express router** with the five CRUD routes for `users`, wired to PostgreSQL through the `pg` pool.
**Why it is used:** A router groups all the `/users` URLs in one file, so the app stays organized as it grows.
**When to use it:** One router per resource (`users`, `posts`, `comments`).

**Analogy:** A **department phone directory**. Calls for "users" go to one desk, and the rest of the office doesn't need to know how it works.

> **Note:** for now the SQL sits inside the handlers, so you can see the whole path. The repository refactor moves it out later.

### `src/pool.js`: one shared connection pool
```js
const { Pool } = require("pg");

module.exports = new Pool({ connectionString: process.env.DATABASE_URL });
```

### `src/routes/users.js`
```js
const express = require("express");
const pool = require("../pool");

const router = express.Router();

router.get("/users", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, username, bio FROM users ORDER BY id"
  );
  res.json(rows);
});

router.get("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const { rows } = await pool.query(
    "SELECT id, username, bio FROM users WHERE id = $1",
    [id]
  );
  if (rows.length === 0) return res.status(404).json({ error: "User not found" });
  res.json(rows[0]);
});

router.post("/users", async (req, res) => {
  const { username, bio = null } = req.body ?? {};
  if (!username) return res.status(400).json({ error: "username is required" });

  try {
    const { rows } = await pool.query(
      "INSERT INTO users (username, bio) VALUES ($1, $2) RETURNING id, username, bio",
      [username, bio]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Username already taken" });
    if (err.code === "23514") return res.status(400).json({ error: "Username is too short" });
    throw err;
  }
});

router.put("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });
  const { username, bio } = req.body ?? {};

  const { rows } = await pool.query(
    `UPDATE users
     SET username = COALESCE($1, username),
         bio = COALESCE($2, bio),
         updated_at = NOW()
     WHERE id = $3
     RETURNING id, username, bio`,
    [username ?? null, bio ?? null, id]
  );
  if (rows.length === 0) return res.status(404).json({ error: "User not found" });
  res.json(rows[0]);
});

router.delete("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const { rowCount } = await pool.query("DELETE FROM users WHERE id = $1", [id]);
  if (rowCount === 0) return res.status(404).json({ error: "User not found" });
  res.status(204).end();
});

module.exports = router;
```
| Piece | Why |
|---|---|
| `$1`, `$2` | **Parameters**, never glue user input into SQL (topic 197) |
| `RETURNING` | Sends the saved row back (topic 26) |
| `err.code === "23505"` | The unique-violation code (topic 104), turned into a friendly `409` |
| `err.code === "23514"` | The check-violation code (the 3-character rule) |
| `COALESCE($1, username)` | Keeps the old value when the request doesn't send one |
| `req.body ?? {}` | In Express 5, `req.body` is `undefined` when no body was parsed |
| `rowCount === 0` | Nothing matched, so reply `404` |
| `204` | Success with no body |

### `src/app.js`
```js
const express = require("express");
const usersRouter = require("./routes/users");

const app = express();
app.use(express.json());
app.use(usersRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

module.exports = app;
```
The last function is an **error handler** (four arguments). In Express 5, errors thrown inside an `async` handler reach it automatically. In Express 4, wrap each handler in `try/catch`.

### `src/index.js`
```js
require("dotenv").config();
const app = require("./app");

app.listen(3005, () => console.log("Listening on port 3005"));
```
`dotenv` loads first, so `DATABASE_URL` exists when `pool.js` runs. Keeping `app` separate from `listen` makes the app easy to test later.

### Run it
```bash
npm run dev
```
**Output:**
```
Listening on port 3005
```

### Try every route
On Windows PowerShell, use `curl.exe` instead of `curl`. The quoting is easiest in Command Prompt or Git Bash.
```bash
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"monahan93","bio":"Hello"}'
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"pferrer"}'
```
**Output:**
```
{"id":1,"username":"monahan93","bio":"Hello"}
{"id":2,"username":"pferrer","bio":null}
```
```bash
curl http://localhost:3005/users
curl http://localhost:3005/users/1
curl -X PUT http://localhost:3005/users/2 -H "Content-Type: application/json" -d '{"bio":"Photographer"}'
```
**Output:**
```
[{"id":1,"username":"monahan93","bio":"Hello"},{"id":2,"username":"pferrer","bio":null}]
{"id":1,"username":"monahan93","bio":"Hello"}
{"id":2,"username":"pferrer","bio":"Photographer"}
```
**Errors:**
```bash
curl http://localhost:3005/users/99          # {"error":"User not found"}          (404)
curl http://localhost:3005/users/abc         # {"error":"Invalid id"}              (400)
curl -X POST http://localhost:3005/users -H "Content-Type: application/json" -d '{"username":"pferrer"}'
                                             # {"error":"Username already taken"}  (409)
curl -X DELETE http://localhost:3005/users/2 # (no body)                           (204)
```
The duplicate attempt used up id 3 (topic 26), so the next new user gets id 4. Confirm in `psql`:
```sql
SELECT id, username, bio FROM users ORDER BY id;
```
**Output:**
```
 id | username  | bio
----+-----------+-------
  1 | monahan93 | Hello
(1 row)
```

### Status codes used
| Code | Meaning | Used for |
|---|---|---|
| `200` | OK | Reads and updates |
| `201` | Created | A successful `POST` |
| `204` | No content | A successful `DELETE` |
| `400` | Bad request | Missing or invalid input |
| `404` | Not found | No such user |
| `409` | Conflict | Duplicate username |
| `500` | Server error | Anything unexpected |

> ⚠️ **Warning:** **Validate input before it reaches the database.** This router only does basic checks. A real app uses a schema library like Zod (topic 62).

> ⚠️ **Warning:** Never send `err.message` to the client. Database errors can reveal table and column names (topic 68).

> ⚠️ **Warning:** No login or permission checks exist here, so don't expose this server to the internet.

> 🏆 **Golden Rule:** **One router per resource, parameters for every value, and friendly status codes for every failure.** The database's constraints are your last line of defense.