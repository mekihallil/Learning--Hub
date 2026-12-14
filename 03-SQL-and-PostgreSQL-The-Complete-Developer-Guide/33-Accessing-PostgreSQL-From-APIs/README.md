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