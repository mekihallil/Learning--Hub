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