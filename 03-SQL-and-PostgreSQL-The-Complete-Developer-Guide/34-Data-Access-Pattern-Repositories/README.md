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



