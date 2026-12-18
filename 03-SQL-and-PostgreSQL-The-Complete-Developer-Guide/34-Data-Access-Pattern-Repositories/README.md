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