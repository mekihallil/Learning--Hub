## 💉 204. SQL Injection Exploits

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