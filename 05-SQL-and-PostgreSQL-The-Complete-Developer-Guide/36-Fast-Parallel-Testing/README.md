## 🧪 217. A Note on Testing

**What it does:** Introduces **automated tests**: small programs that call your code and check the results, so you don't have to click through the API by hand.
**Why it is used:** You've already changed this project several times (the repository refactor, the camelCase fix). Tests tell you in seconds whether a change **broke** something.
**When to use it:** Before you refactor, and every time you fix a bug.

**Analogy:** A **checklist before takeoff**. A pilot could remember everything, but the checklist catches what memory forgets.

### The kinds of test
| Kind | Checks | Speed |
|---|---|---|
| **Unit** | One function alone, like `toCamelCase` | Fastest |
| **Integration** | Several pieces together: route, repository, and a **real database** | Medium |
| **End-to-end** | The whole app through a browser | Slowest |

We'll write **integration tests**, because most bugs in this project live where the routes meet SQL.

### Why a real database, not a fake?
| | Mocked database | Real (test) database |
|---|---|---|
| Speed | Faster | A little slower |
| Catches a **wrong SQL query** | ❌ | ✅ |
| Catches a **violated constraint** (topics 95 to 104) | ❌ | ✅ |
| Setup | Easy | A second database (topic 219) |

A mock only proves your code calls the database. It can't prove the SQL is right.

### The shape of every test
```
Arrange   set up the starting state
Act       call the route
Assert    check what happened
```

### Install
```bash
npm install --save-dev jest supertest
```
Add to `package.json`:
```json
{
  "scripts": {
    "test": "jest --runInBand"
  },
  "jest": {
    "testEnvironment": "node"
  }
}
```
| Setting | Why |
|---|---|
| `testEnvironment: node` | A server, not a browser |
| `--runInBand` | Runs test files **one at a time**. Several files sharing one database would otherwise trample each other's rows |

Put tests in a `test/` folder, in files named `something.test.js`. Jest finds them automatically.

### Why `app.js` is separate from `listen`
Topic 203 split them on purpose. Tests import `app` and let Supertest call it directly, so **no port is opened**.

### Plan
| Topic | Step |
|---|---|
| 218 | Write a test that checks the user count |
| 219 | Connect it to a **test database** |
| 220 | **Disconnect** cleanly so Jest can exit |

> ⚠️ **Warning:** **Never run tests against your development or production database.** Tests delete data (topic 219 adds a safety check).

> ⚠️ **Warning:** A passing test only proves what it checks. A weak test gives false confidence.

> 🏆 **Golden Rule:** **Arrange, act, assert.** Keep each test small and about one behavior.





## ✅ 218. Assertions Around User Count

**What it does:** Writes the first real tests. A test creates a user through the API, then **asserts** that the number of users in the database went up by exactly one.
**Why it is used:** The HTTP reply (`201`) can say "created" while nothing was actually saved. Counting rows checks the **database**, not just the answer.
**When to use it:** For any route that creates or deletes rows.

**Analogy:** **Counting the cash drawer** before and after a sale, instead of trusting the receipt.

### Step 1: add a `count` method to `UserRepo`
```js
static async count() {
  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM users");
  return rows[0].count;
}
```
`::int` turns the result into a normal number. Without it, `pg` returns `COUNT` as a **string** (topic 207).

### Step 2: write `test/users.test.js`
```js
const request = require("supertest");
const app = require("../src/app");
const UserRepo = require("../src/repos/user-repo");

describe("POST /users", () => {
  it("creates a user", async () => {
    const startCount = await UserRepo.count();

    const res = await request(app)
      .post("/users")
      .send({ username: "testuser", bio: "hi" })
      .expect(201);

    const finishCount = await UserRepo.count();

    expect(finishCount - startCount).toBe(1);
    expect(res.body).toMatchObject({ username: "testuser", bio: "hi" });
  });

  it("rejects a duplicate username and saves nothing", async () => {
    await UserRepo.insert("dupe", null);
    const startCount = await UserRepo.count();

    await request(app).post("/users").send({ username: "dupe" }).expect(409);

    expect(await UserRepo.count()).toBe(startCount);
  });
});
```

### What each line checks
| Line | Checks |
|---|---|
| `.expect(201)` | A **Supertest** assertion on the HTTP status |
| `expect(a).toBe(b)` | A **Jest** assertion (strict equality) |
| `toMatchObject({...})` | The body **contains** those fields. Extra fields like `id` are fine |
| `finishCount - startCount` | Compares the **change**, so it works whatever rows already exist |

### Matchers you'll use most
| Matcher | Meaning |
|---|---|
| `toBe(1)` | Exactly equal (numbers, strings, booleans) |
| `toEqual({...})` | Deep equality for objects and arrays |
| `toMatchObject({...})` | An object contains these fields |
| `toBeNull()` | The value is `null` |
| `expect.any(Number)` | "Some number," for things like new ids |

### What a failing assertion looks like
If the route saved nothing, you'd see:
```
expect(received).toBe(expected)

Expected: 1
Received: 0
```
Read it as: "I expected a difference of 1, and I got 0."

### Don't run it yet
> ⚠️ **Warning:** **These tests insert real rows into whatever `DATABASE_URL` points at**, which is your **development** database right now. Wait for topic 219, which points them at a separate test database first.

> ⚠️ **Warning:** **Always `await` inside an `async` test.** A forgotten `await` lets the test finish before the check runs, so it "passes" without testing anything.

> ⚠️ **Warning:** Test the **failure path** as well as the happy path. The duplicate test proves the constraint and the `409` both work.

> 🏆 **Golden Rule:** **Assert on the database, not only on the response.** Count before, act, count after.





## 🔌 219. Connecting to a DB For Tests

**What it does:** Creates a **separate test database**, runs the migrations on it, points Jest at it, and **cleans the table before each test**.
**Why it is used:** Tests create and delete rows constantly. They must never touch real data, and each test needs a **known starting state**.
**When to use it:** Once per project, before running any database test.

**Analogy:** A **practice kitchen** next to the real one. Cooks can burn things there, and the restaurant's customers never notice.

### Step 1: create the database
```sql
CREATE DATABASE social_api_test;
```
**Output:**
```
CREATE DATABASE
```

### Step 2: run the migrations on it
The `_test` database needs the same tables. Point the tool at it for **one** command.

**macOS or Linux:**
```bash
DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/social_api_test npm run migrate up
```
**Windows PowerShell:**
```powershell
$env:DATABASE_URL="postgres://postgres:YOURPASSWORD@localhost:5432/social_api_test"
npm run migrate up
Remove-Item Env:DATABASE_URL
```
**Windows Command Prompt:**
```
set "DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/social_api_test"
npm run migrate up
set DATABASE_URL=
```
**Output (shape):**
```
> Migrating files:
> - 1796870000000_add-users-table
Migrations complete!
```
The last line in the Windows examples **removes** the variable, so the next `npm run dev` doesn't accidentally use the test database. Check the result:
```sql
\c social_api_test
\dt
```
**Output:**
```
             List of relations
 Schema |     Name     | Type  |  Owner
--------+--------------+-------+----------
 public | pgmigrations | table | postgres
 public | users        | table | postgres
(2 rows)
```

### Step 3: a test connection string
Create `.env.test`:
```
DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/social_api_test
```
Add it to `.gitignore`, because it holds a password:
```
.env.test
```

### Step 4: load it before any test, with a safety check
Create `test/setup-env.js`:
```js
require("dotenv").config({ path: ".env.test", override: true });

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing. Create .env.test");

const dbName = new URL(url).pathname.slice(1);
if (!dbName.endsWith("_test")) {
  throw new Error(`Refusing to run tests on "${dbName}". The database name must end with _test.`);
}
```
Register it in `package.json`:
```json
"jest": {
  "testEnvironment": "node",
  "setupFiles": ["./test/setup-env.js"]
}
```
| Piece | Why |
|---|---|
| `setupFiles` | Runs before each test file loads, so `src/pool.js` reads the **test** URL |
| `override: true` | `.env.test` wins over any `DATABASE_URL` left in your terminal |
| The `_test` name check | **Stops a catastrophe**: tests refuse to run on a real database |

### Step 5: start every test from a clean table
Add to `test/users.test.js`, after the `require` lines:
```js
const pool = require("../src/pool");

beforeEach(async () => {
  await pool.query("TRUNCATE users RESTART IDENTITY");
});
```
`beforeEach` runs before every test. `TRUNCATE ... RESTART IDENTITY` empties the table and resets the ids (topic 135).

### Step 6: run the tests
```bash
npm test
```
**Output (shape; timings will differ):**
```
 PASS  test/users.test.js
  POST /users
    ✓ creates a user (45 ms)
    ✓ rejects a duplicate username and saves nothing (18 ms)

Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Time:        0.9 s
```
Both pass, **but the terminal doesn't come back**. After a while Jest prints:
```
Jest did not exit one second after the test run has completed.
This usually means that there are asynchronous operations that weren't stopped in your tests.
```
Press `Ctrl + C`. Topic 220 fixes the cause.

### Prove your dev data is safe
```sql
\c social_api
SELECT COUNT(*) FROM users;
```
It shows your original users, untouched.

> ⚠️ **Warning:** `TRUNCATE` deletes **everything** in the table. That's only safe because of the `_test` check above.

> ⚠️ **Warning:** `--runInBand` matters here. Parallel test files would truncate each other's rows mid-test.

> ⚠️ **Warning:** When the schema changes, run the migrations on the test database too, or tests fail with `relation "..." does not exist`.

> 🏆 **Golden Rule:** **Tests get their own database, with its name checked, and a clean table before every test.**





## 🔚 220. Disconnecting After Tests

**What it does:** Closes the connection pool when the tests finish, so **Jest can exit** instead of hanging.
**Why it is used:** An open `pg` pool keeps the Node process alive, waiting for more queries that never come.
**When to use it:** Every project that opens a database connection in tests.

**Analogy:** **Turning off the lights** when you leave. The building (Jest) can't lock up while a light is still on.

### The fix: close the pool after all tests
```js
afterAll(async () => {
  await pool.end();
});
```
`pool.end()` closes every connection, and it returns a promise, so you `await` it.

### Do it once for every test file
Closing the pool in each file is easy to forget. Create `test/setup-after-env.js`:
```js
const pool = require("../src/pool");

afterAll(async () => {
  await pool.end();
});
```
Register it:
```json
"jest": {
  "testEnvironment": "node",
  "setupFiles": ["./test/setup-env.js"],
  "setupFilesAfterEnv": ["./test/setup-after-env.js"]
}
```
| Setting | Runs | Has `afterAll`? |
|---|---|---|
| `setupFiles` | **Before** the test framework loads | ❌ No |
| `setupFilesAfterEnv` | **After** the framework loads, before each test file | ✅ Yes |

Each test file gets its **own** module registry, so each one gets its own pool. This setup file closes it in every file, and the pool isn't connected until a query runs, so it costs nothing.

### Run the tests again
```bash
npm test
```
**Output (shape):**
```
 PASS  test/users.test.js
  POST /users
    ✓ creates a user (41 ms)
    ✓ rejects a duplicate username and saves nothing (17 ms)

Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Time:        0.8 s
Ran all test suites.
```
The prompt returns immediately. 🎉

### Quick fixes people try (and why not)
| Fix | Verdict |
|---|---|
| `pool.end()` in `afterAll` | ✅ The right fix |
| `jest --forceExit` | ⚠️ Kills Jest with connections still open. It **hides** the problem |
| `jest --detectOpenHandles` | ✅ A **diagnostic**: it lists what is keeping Jest alive |

### Common mistakes
| Mistake | Symptom |
|---|---|
| Closing the pool in **two** places | `Error: Called end on pool more than once` |
| Closing it in `afterEach` | `Cannot use a pool after calling end on the pool` |
| Forgetting `await` | The process may exit before the connections close |
| Running the **dev server** with the same pool code | Fine. Only the **tests** close the pool |

### Your finished test setup
```
test/
├── setup-env.js          ← loads .env.test, checks the _test name
├── setup-after-env.js    ← closes the pool after every test file
└── users.test.js         ← the tests
```
| Step | Where |
|---|---|
| Choose the test database | `setup-env.js` |
| Clean the table | `beforeEach` in each test file |
| Test the behavior | `it(...)` blocks |
| Close the pool | `setup-after-env.js` |

> ⚠️ **Warning:** If Jest still hangs, run `npx jest --detectOpenHandles`. It points at what's still open (often a second pool or an unfinished server).

> ⚠️ **Warning:** Don't call `app.listen` in the code your tests import. Tests use Supertest, which doesn't need a port (topic 203).

> 🏆 **Golden Rule:** **Whatever you open in a test, you close in a test.** `pool.end()` in `afterAll` lets Jest finish cleanly.






## 🗄️ 221. Multi-DB Setup

**What it does:** Sets up **one project with several databases**: one for development, one for tests, with a script and an env file for each.
**Why it is used:** Tests delete data. They must never share a database with the data you're working with (topic 219).
**When to use it:** Every project that has tests.

**Analogy:** A **practice kitchen** and a **real kitchen**, with separate keys.

### The databases
| Database | Used by | Env file |
|---|---|---|
| `social_api` | `npm run dev` | `.env` |
| `social_api_test` | `npm test` | `.env.test` |

```sql
SELECT datname FROM pg_database WHERE datname LIKE 'social_api%' ORDER BY datname;
```
**Output:**
```
     datname
-----------------
 social_api
 social_api_test
(2 rows)
```
Production runs on a **separate server** with its own credentials, not just another database name.

### One script per environment
```bash
npm install --save-dev dotenv-cli
```
Add to `package.json`:
```json
"scripts": {
  "migrate:dev": "dotenv -e .env -- node-pg-migrate",
  "migrate:test": "dotenv -e .env.test -- node-pg-migrate"
}
```
`dotenv -e FILE --` loads that file, then runs the command. It works on macOS, Linux, and Windows, with no `set` or `export` needed.
```bash
npm run migrate:test up
```
**Output (shape):**
```
> Migrating files:
> - 1796870000000_add-users-table
Migrations complete!
```
`npm` passes the extra word (`up`) to the end of the command.

### Check which database you're on
```sql
SELECT current_database();
```
**Output (when connected through `.env.test`):**
```
 current_database
------------------
 social_api_test
(1 row)
```

### Share the setup, not the secrets
Commit `.env.example` (placeholders only), and keep the real files out of Git:
```
# .env.example
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/DATABASE_NAME
```
```
# .gitignore
.env
.env.test
```

> ⚠️ **Warning:** **A migration run without `dotenv -e` uses whatever `DATABASE_URL` your terminal holds.** Use the `migrate:dev` and `migrate:test` scripts so you can't mix them up.

> ⚠️ **Warning:** Both databases need the **same schema**. After adding a migration, run it on **both**.

> 🏆 **Golden Rule:** **One database per purpose, one env file per database, one script per environment.**





## 🎭 222. Assumptions Around Content

**What it does:** Shows the **hidden assumptions** tests make about what is already in the table, and why they break.
**Why it is used:** A test that passes alone and fails in a group costs hours. The cause is nearly always an assumption about the data.
**When to use it:** Whenever you write a test that reads rows.

**Analogy:** A recipe that says "use the eggs in the fridge," and assumes **someone didn't use them**.

### A fragile test
```js
it("lists users", async () => {
  await UserRepo.insert("alice", null);
  const res = await request(app).get("/users").expect(200);

  expect(res.body).toHaveLength(1);   // assumes the table was empty
  expect(res.body[0].id).toBe(1);     // assumes ids start at 1
});
```
It passes only if the table was empty and its ids were reset first.

### The assumptions hiding inside
| Assumption | Breaks when |
|---|---|
| The table is **empty** | Another test (or leftover data) wrote rows |
| Ids **start at 1** | The counter wasn't reset (topic 26) |
| Rows come back in a **certain order** | There's no `ORDER BY` (topic 59) |
| A username is **unused** | Another test file inserted it too (`UNIQUE`) |
| **Nobody else** is writing | Test files run at the same time (topic 223) |

### What a break looks like
```
expect(received).toHaveLength(expected)

Expected length: 1
Received length: 3
```

### Four ways to fix it
| Fix | Idea |
|---|---|
| **Reset before each test** | `TRUNCATE users RESTART IDENTITY` in `beforeEach` (topic 219) |
| **Compare changes, not totals** | Count before and after (topic 218) |
| **Look only for your own row** | Find it by the id you just got back |
| **Isolate the data** | Give each test file its own tables (topics 224 to 228) |

### A sturdier version
```js
it("lists a newly created user", async () => {
  const alice = await UserRepo.insert("alice", null);
  const res = await request(app).get("/users").expect(200);

  expect(res.body.map((u) => u.id)).toContain(alice.id);
});
```
It assumes nothing about the other rows. The cost is that you can no longer assert "exactly these users".

> ⚠️ **Warning:** Resetting in `beforeEach` fixes the **order** problem inside one file. It **can't** stop a **different** file from writing at the same time.

> ⚠️ **Warning:** Hard-coded ids (`id: 1`) are the most common hidden assumption. Use the id the API returned.

> 🏆 **Golden Rule:** **A test should either create all the data it needs, or ignore the data it didn't create.**







## ⚡ 223. Issues with Parallel Tests

**What it does:** Shows that **Jest runs test files at the same time** by default, and how two files sharing one database corrupt each other's data.
**Why it is used:** `--runInBand` (topic 217) hid this. Removing it is faster, but it exposes the clash.
**When to use it:** When tests pass one by one and fail together, or fail only sometimes (**flaky** tests).

**Analogy:** Two cooks sharing **one cutting board**. Each is sure the board holds only their onions.

### How Jest runs tests
| Level | Order |
|---|---|
| Test **files** | In **parallel**, in separate worker processes |
| `it` blocks **inside one file** | **One after another** |

### Two files that share `users`
`test/parallel-a.test.js`:
```js
const pool = require("../src/pool");
const UserRepo = require("../src/repos/user-repo");

beforeEach(() => pool.query("TRUNCATE users RESTART IDENTITY"));

it("a: sees only its own user", async () => {
  await UserRepo.insert("user_a", null);
  await new Promise((resolve) => setTimeout(resolve, 200)); // gives the other file time to interfere
  const names = (await UserRepo.find()).map((u) => u.username);
  expect(names).toEqual(["user_a"]);
});
```
`test/parallel-b.test.js` is identical, with `user_b`. (The `setTimeout` makes the clash easy to trigger. Real tests clash with no delay, just less often.)

### Run them at the same time
Force two workers, **without** `--runInBand`:
```bash
npx jest --maxWorkers=2
```
**Output (a typical failure; the details vary between runs):**
```
 FAIL  test/parallel-a.test.js
  ✕ a: sees only its own user (208 ms)

    expect(received).toEqual(expected)

    - Expected  - 1
    + Received  + 1

      Array [
    -   "user_a",
    +   "user_b",
      ]
```
**Run it a few times**: sometimes one file fails, sometimes both, sometimes neither. That's the signature of a **race condition**.

### What went wrong
```
File A:  TRUNCATE ─ insert user_a ──────────── read ✕
File B:                   TRUNCATE ─ insert user_b ─ read
```
B's `TRUNCATE` deleted A's row, so A read B's data.

### Jest may hide it
Jest runs **in band automatically** when it expects tests to be fast (a single file, or one CPU). Use `--maxWorkers=2` to **force** parallel runs when you're hunting a clash.

### The options
| Option | Trade-off |
|---|---|
| `--runInBand` | ✅ Safe and simple, but slow as tests grow |
| One **database** per worker | ✅ Fully isolated. ❌ Creating databases is slow, and each needs its own migrations |
| One **schema** per worker | ✅ Isolated and cheap (topics 224 to 228) |
| Wrap each test in a **transaction** and roll back | ✅ Fast. ❌ Doesn't work if the code under test opens its own transactions, or uses several connections |

### Remove the demo files
Delete `test/parallel-a.test.js` and `test/parallel-b.test.js`, or keep them to **prove** the fix in topic 228.

> ⚠️ **Warning:** **A flaky test is a bug.** Don't re-run until it passes. Find the shared state.

> ⚠️ **Warning:** The clash isn't only about `TRUNCATE`. Two files inserting the same `UNIQUE` username also fail.

> 🏆 **Golden Rule:** **Parallel test files must not share mutable data.** Isolate them, or run them one at a time.






## 🧱 224. Isolation with Schemas

**What it does:** Introduces **schemas**: named **folders inside one database**, each holding its own copy of the tables. Give each test worker its own schema, and the workers can't touch each other's rows.
**Why it is used:** It gives near-complete isolation without the cost of creating a whole database for every worker.
**When to use it:** Parallel tests, or any time you want separate sets of identical tables in one database.

**Analogy:** **Folders on a disk**. Two folders can each hold a file called `users`, and they don't conflict.

### The picture
```
database: social_api_test
├── schema public     users, pgmigrations
├── schema test_1     users, pgmigrations   ← worker 1
└── schema test_2     users, pgmigrations   ← worker 2
```
`test_1.users` and `test_2.users` are **different tables**, with separate rows, constraints, and id counters.

### Schema, database, or transaction?
| | Own **database** per worker | Own **schema** per worker | Test in a rolled-back **transaction** |
|---|---|---|---|
| Rows isolated | ✅ | ✅ | ✅ |
| Cost to create | Slow | **Fast** | None |
| Own id counters and constraints | ✅ | ✅ | Shared |
| Works if your code opens its own transactions | ✅ | ✅ | ❌ |
| Extra connections to the server | Separate pools | **One database** | One database |

### Terms
| Term | Meaning |
|---|---|
| **Schema** | A namespace for tables, views, and indexes inside one database |
| `public` | The schema you've been using all along |
| **Qualified name** | `schema.table`, such as `test_1.users` |

In PostgreSQL a schema is **not** a separate database. One connection can reach every schema in its database. In MySQL, "schema" means "database," so the word differs between systems.

### The plan for topics 225 to 228
| Topic | Step |
|---|---|
| 225 | Create and use schemas in SQL |
| 226 | Control which schema a bare table name means |
| 227 | Make the app use a schema chosen by the test |
| 228 | Put it all together |

> ⚠️ **Warning:** Schemas isolate **tables**, not the **server**. Settings, roles, and extensions are shared by the whole database.

> ⚠️ **Warning:** Sequences and indexes are per schema too, so ids restart separately in each one.

> 🏆 **Golden Rule:** **A schema is a folder of tables.** One schema per test worker keeps parallel tests apart.






## 🛠️ 225. Creating and Accessing Schemas

**What it does:** Shows the SQL to **create** schemas, put tables in them, **reach** them with qualified names, and **remove** them.
**Why it is used:** Once you've seen two same-named tables coexist, the test strategy makes sense.
**When to use it:** Practice in `psql` before the Jest setup.

**Analogy:** Creating folders, saving the same file name in each, and opening each by its full path.

Connect to your test database:
```sql
\c social_api_test
```

### Create two schemas, with a table in each
```sql
CREATE SCHEMA demo_a;
CREATE SCHEMA demo_b;

CREATE TABLE demo_a.users (id SERIAL PRIMARY KEY, username VARCHAR(30));
CREATE TABLE demo_b.users (id SERIAL PRIMARY KEY, username VARCHAR(30));
```
**Output:**
```
CREATE SCHEMA
CREATE SCHEMA
CREATE TABLE
CREATE TABLE
```

### Add different rows
```sql
INSERT INTO demo_a.users (username) VALUES ('alice');
INSERT INTO demo_b.users (username) VALUES ('bob'), ('carol');

SELECT 'a' AS schema, COUNT(*) FROM demo_a.users
UNION ALL
SELECT 'b', COUNT(*) FROM demo_b.users;
```
**Output:**
```
INSERT 0 1
INSERT 0 2
 schema | count
--------+-------
 a      |     1
 b      |     2
(2 rows)
```
Same table name, different data. The id counters are separate too:
```sql
SELECT id, username FROM demo_a.users;
SELECT id, username FROM demo_b.users ORDER BY id;
```
**Output:**
```
 id | username
----+----------
  1 | alice
(1 row)

 id | username
----+----------
  1 | bob
  2 | carol
(2 rows)
```

### List what exists
```sql
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name NOT LIKE 'pg\_%' AND schema_name <> 'information_schema'
ORDER BY schema_name;
```
**Output:**
```
 schema_name
-------------
 demo_a
 demo_b
 public
(3 rows)
```
In `psql`, `\dn` lists schemas, and `\dt demo_a.*` lists the tables in one.

### Remove a schema
```sql
DROP SCHEMA demo_a;
```
**Output:**
```
ERROR:  cannot drop schema demo_a because other objects depend on it
DETAIL:  table demo_a.users depends on schema demo_a
HINT:  Use DROP ... CASCADE to drop the dependent objects too.
```
`CASCADE` removes the schema **and everything in it**. We'll do that at the end of topic 226, so keep both schemas for now.

### Naming rules
| Rule | Detail |
|---|---|
| Lowercase, letters, digits, underscore | Start with a letter or underscore |
| **Never start with `pg_`** | Reserved for the system |
| Use a prefix like `test_` | Easy to find and clean up |

> ⚠️ **Warning:** **`DROP SCHEMA ... CASCADE` deletes every table in it, with no confirmation.** Be sure of the name.

> ⚠️ **Warning:** `public.users` and `demo_a.users` are unrelated. A `CREATE TABLE users` without a schema goes wherever the search path says (topic 226).

> 🏆 **Golden Rule:** **`schema.table` is a table's full name.** The same short name can live in many schemas.






## 🧭 226. Controlling Schema Access with Search Paths

**What it does:** The **`search_path`** setting decides which schema a **bare** table name (`users`, with no schema) refers to.
**Why it is used:** Your repository writes `SELECT * FROM users`. A search path lets the same SQL hit `test_1.users` in one worker and `test_2.users` in another, **without changing any query**.
**When to use it:** Whenever the same code must run against different schemas.

**Analogy:** A **list of folders to check, in order**. Asking for "report" opens the first folder that has a file by that name.

### See the current path
```sql
SHOW search_path;
```
**Output:**
```
   search_path
-----------------
 "$user", public
(1 row)
```
`"$user"` means "a schema named like the current role, if one exists." Otherwise Postgres uses `public`.

### Change it for this session
(This continues with the `demo_a` and `demo_b` schemas from topic 225.)
```sql
SET search_path TO demo_a;
SELECT username FROM users;
```
**Output:**
```
SET
 username
----------
 alice
(1 row)
```
```sql
SET search_path TO demo_b;
SELECT username FROM users ORDER BY id;
SELECT current_schema();
```
**Output:**
```
SET
 username
----------
 bob
 carol
(2 rows)

 current_schema
----------------
 demo_b
(1 row)
```
The query text didn't change, but the table did.

### Several schemas: the first match wins
```sql
SET search_path TO demo_a, public;
```
Postgres looks in `demo_a`, then `public`. A name found in both resolves to `demo_a`.

### New tables go in the first schema
```sql
SET search_path TO demo_a, public;
CREATE TABLE notes (id INT);

SELECT schemaname, tablename FROM pg_tables WHERE tablename = 'notes';
```
**Output:**
```
CREATE TABLE
 schemaname | tablename
------------+-----------
 demo_a     | notes
(1 row)
```

### A qualified name ignores the path
```sql
SELECT username FROM demo_b.users ORDER BY id;
```
Always reaches `demo_b`, whatever the search path says.

### How long a setting lasts
| Command | Lasts |
|---|---|
| `SET search_path TO x;` | The rest of **this connection** |
| `SET LOCAL search_path TO x;` | The current **transaction** |
| `ALTER ROLE name SET search_path TO x;` | Every future connection for that role |
| `ALTER DATABASE name SET search_path TO x;` | Every future connection to that database |
| `RESET search_path;` | Back to the default |

### Clean up
```sql
RESET search_path;
DROP SCHEMA demo_a, demo_b CASCADE;
```
**Output:**
```
RESET
DROP SCHEMA
```
(Psql also prints `NOTICE: drop cascades to ...` lines.)

> ⚠️ **Warning:** **A connection pool means many connections.** `SET search_path` on one connection doesn't affect the others, so it must be applied to **every** connection (topic 227).

> ⚠️ **Warning:** If the first schema doesn't exist, Postgres skips it silently and uses the next. A typo in a schema name can send queries to `public`.

> ⚠️ **Warning:** Don't put untrusted schemas ahead of `public` in a real app's search path, because they could shadow your tables.

> 🏆 **Golden Rule:** **The search path turns a table name into a table.** Change the path, not the SQL.






## 🚦 227. Routing Schema Access

**What it does:** Makes the **app's connection pool** use the schema that a test chooses, by applying a search path to **every new connection**.
**Why it is used:** The pool opens several connections, and they all need to see the same schema.
**When to use it:** Between the SQL in topic 226 and the full test setup in topic 228.

**Analogy:** Handing every worker a **map that opens at the right folder**.

### Three ways to route a connection
| Way | How | Verdict |
|---|---|---|
| **`connect` event** | The pool runs `SET search_path` on each new connection | ✅ Used here. Simple and certain |
| Connection **`options`** | `options: "-c search_path=test_1"` in the pool config | ✅ Neat, but check your `pg` version's docs |
| **Role per schema** | A role named like the schema, with `"$user"` first in the path | ⚠️ More setup (create roles, passwords, grants) |

### Update `src/pool.js`
```js
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const schema = process.env.DB_SCHEMA;
if (schema) {
  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) {
    throw new Error(`Invalid schema name: ${schema}`);
  }
  pool.on("connect", (client) => {
    client.query(`SET search_path TO ${schema}`).catch(console.error);
  });
}

module.exports = pool;
```
| Piece | Why |
|---|---|
| `DB_SCHEMA` unset | Development and production use the default path, so nothing changes |
| The regex | The schema name goes straight into SQL (it can't be a `$1` parameter), so **only safe names pass** |
| `pool.on("connect", ...)` | Runs once for **each** connection the pool opens, before your own queries on it |

### Choose the schema in the test setup
In `test/setup-env.js`, after loading `.env.test`:
```js
process.env.DB_SCHEMA = `test_${process.env.JEST_WORKER_ID || 1}`;
```
`JEST_WORKER_ID` is `1`, `2`, `3`, ... one per worker process (and `1` with `--runInBand`).

### Check that it works
Add `test/schema.test.js`:
```js
const pool = require("../src/pool");

it("uses this worker's search path", async () => {
  const { rows } = await pool.query("SHOW search_path");
  expect(rows[0].search_path).toBe(`test_${process.env.JEST_WORKER_ID}`);
});
```
```bash
npx jest test/schema.test.js
```
**Output (shape):**
```
 PASS  test/schema.test.js
  ✓ uses this worker's search path (14 ms)
```
It checks the **path**. The schema itself doesn't exist yet, and topic 228 creates it.

> ⚠️ **Warning:** **Never build SQL from user input**, as `SET search_path TO ${schema}` does. It's acceptable here only because the name is validated and comes from your own test setup.

> ⚠️ **Warning:** The pool's `connect` handler isn't awaited. It's safe because `pg` queues your queries after the `SET` on that connection, but add `.catch` so a failure isn't silent.

> 🏆 **Golden Rule:** **Route at the connection, not in each query.** The repository's SQL stays exactly as it was.






## 🎯 228. Strategy for Isolation

**What it does:** Combines everything into **one working strategy**: each Jest worker gets its **own schema**, created and migrated once, so test files can finally run **in parallel**.
**Why it is used:** You get speed (parallel files) and safety (no shared rows).
**When to use it:** Once, as your project's standard test setup.

**Analogy:** Every cook gets **their own cutting board**, set out once at the start of the shift.

### The strategy
| When | What happens | Where |
|---|---|---|
| **Once per run** | Drop leftover `test_*` schemas | `global-setup.js` |
| **Once per worker** | Create the schema and run the migrations (if missing) | `beforeAll` in `setup-after-env.js` |
| **Before each test** | `TRUNCATE users RESTART IDENTITY` | `beforeEach` in each test file |
| **After each file** | Close the pool | `afterAll` in `setup-after-env.js` |

### `test/helpers/load-test-env.js`
```js
require("dotenv").config({ path: ".env.test", override: true });

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing. Create .env.test");

const dbName = new URL(url).pathname.slice(1);
if (!dbName.endsWith("_test")) {
  throw new Error(`Refusing to run tests on "${dbName}". The name must end with _test.`);
}
```
It holds the safety check from topic 219 in one place.

### `test/global-setup.js`
```js
require("./helpers/load-test-env");
const { Client } = require("pg");

module.exports = async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const { rows } = await client.query(
    "SELECT schema_name FROM information_schema.schemata WHERE schema_name LIKE 'test\\_%'"
  );
  for (const { schema_name } of rows) {
    await client.query(`DROP SCHEMA "${schema_name}" CASCADE`);
  }
  await client.end();
};
```

### `test/setup-env.js`
```js
require("./helpers/load-test-env");
process.env.DB_SCHEMA = `test_${process.env.JEST_WORKER_ID || 1}`;
```

### `test/setup-after-env.js`
```js
const { execSync } = require("child_process");
const pool = require("../src/pool");

const schema = process.env.DB_SCHEMA;

beforeAll(async () => {
  const { rows } = await pool.query(
    "SELECT to_regclass($1) IS NOT NULL AS ready",
    [`${schema}.users`]
  );
  if (!rows[0].ready) {
    execSync(
      `npx node-pg-migrate up --schema ${schema} --create-schema --no-lock`,
      { stdio: "pipe" }
    );
  }
}, 30000);

afterAll(async () => {
  await pool.end();
});
```
| Piece | Why |
|---|---|
| `to_regclass(...)` | Returns `NULL` if the table doesn't exist, so the check never throws |
| `--schema` and `--create-schema` | Run the migrations inside this worker's schema, creating it first |
| `--no-lock` | The tool's lock is **database-wide**, so two workers migrating at once would block each other. Different schemas can't clash |
| `30000` | A 30 second timeout, because Jest's default of 5 seconds can be too short for migrations |
| The command runs with the `DATABASE_URL` that `.env.test` loaded | The migrations hit the **test** database |

Check that your version of `node-pg-migrate` supports these flags with `npx node-pg-migrate --help`.

### Configure Jest
```json
"scripts": {
  "test": "jest"
},
"jest": {
  "testEnvironment": "node",
  "globalSetup": "./test/global-setup.js",
  "setupFiles": ["./test/setup-env.js"],
  "setupFilesAfterEnv": ["./test/setup-after-env.js"]
}
```
**`--runInBand` is gone.** Keep the `beforeEach(TRUNCATE)` in each test file (topic 219).

### Prove it works
Add one more test to `test/schema.test.js`:
```js
it("really writes to its own schema", async () => {
  const { rows } = await pool.query("SELECT current_schema() AS schema");
  expect(rows[0].schema).toBe(`test_${process.env.JEST_WORKER_ID}`);
});
```
Run everything, including the two clashing files from topic 223:
```bash
npx jest --maxWorkers=2
```
**Output (shape; timings will differ):**
```
 PASS  test/parallel-a.test.js
 PASS  test/parallel-b.test.js
 PASS  test/users.test.js
 PASS  test/schema.test.js

Test Suites: 4 passed, 4 total
Tests:       7 passed, 7 total
```
Run it **several times**. The flaky failures are gone. Look at what is left in the database:
```sql
\c social_api_test
SELECT schema_name FROM information_schema.schemata WHERE schema_name LIKE 'test\_%' ORDER BY schema_name;
```
**Output:**
```
 schema_name
-------------
 test_1
 test_2
(2 rows)
```
They stay until the next run's `global-setup.js` drops them.

### Why this design
| Choice | Reason |
|---|---|
| **Per worker**, not per file | Migrations run once per worker, not once per test file |
| Reset **in `global-setup`** | Each run starts from the **current** migrations, with no stale tables |
| `TRUNCATE` per test | Cheap, and gives every test a clean table |
| Schema name from `JEST_WORKER_ID` | Predictable, and no random names to clean up |

> ⚠️ **Warning:** Two test files in the **same** worker run one after another, so they safely share `test_N`. Only **different workers** run at once, and they have different schemas.

> ⚠️ **Warning:** The first file in each worker pays the migration time (about a second). More workers means more schemas to build.

> ⚠️ **Warning:** If a migration fails, `beforeAll` fails, so every test in that file is reported as failed. Read the **first** error.

> ⚠️ **Warning:** The `_test` database name check protects you from running `DROP SCHEMA` on the wrong database. Don't remove it.

> 🏆 **Golden Rule:** **Isolate by worker, reset by test, and clean by run.** Parallel files that never share rows never flake.




## 🏗️ 229. Programmatic Schema Creation

**What it does:** A `Context` class that, **in code**, creates a **role** and a **schema** with a random name, runs the **migrations** inside it, and points the app at it.
**Why it is used:** Each test file gets its own private copy of the tables, with no shell commands and no shared rows.
**When to use it:** Once, as your project's standard test setup.

**Analogy:** A **hotel check-in**: each guest (test file) gets a new room (schema) and a key (role) that only opens that room.

### Install
```bash
npm install --save-dev pg-format
```

### `src/pool.js`: create the pool lazily
The pool must be built **after** the test chooses its connection, so create it on first use:
```js
const { Pool } = require("pg");

let pool;
const get = () => (pool ??= new Pool({ connectionString: process.env.DATABASE_URL }));

module.exports = {
  query: (...args) => get().query(...args),
  end: async () => {
    if (pool) await pool.end();
    pool = undefined;
  },
};
```
The repositories still call `pool.query(...)`, so nothing else changes. **Remove** the `DB_SCHEMA` hook from topic 227.

### `test/helpers/load-test-env.js`: add one line
```js
process.env.ADMIN_DATABASE_URL = process.env.DATABASE_URL;   // add after the _test name check
```
This keeps the admin connection safe, because `DATABASE_URL` will be replaced by the role's URL.

### `test/helpers/context.js`
```js
const crypto = require("crypto");
const path = require("path");
const { Client } = require("pg");
const format = require("pg-format");
const { runner } = require("node-pg-migrate");

class Context {
  static async build() {
    const role = "jest_" + crypto.randomBytes(4).toString("hex");
    const password = crypto.randomBytes(8).toString("hex");
    const adminUrl = process.env.ADMIN_DATABASE_URL;

    const admin = new Client({ connectionString: adminUrl });
    await admin.connect();
    await admin.query(format("CREATE ROLE %I WITH LOGIN PASSWORD %L", role, password));
    await admin.query(format("CREATE SCHEMA %I AUTHORIZATION %I", role, role));
    await admin.end();

    const roleUrl = new URL(adminUrl);
    roleUrl.username = role;
    roleUrl.password = password;

    await runner({
      databaseUrl: roleUrl.toString(),
      dir: path.join(__dirname, "..", "..", "migrations"),
      direction: "up",
      schema: role,
      noLock: true,
      log: () => {},
    });

    process.env.DATABASE_URL = roleUrl.toString();
    return new Context(role);
  }

  constructor(role) {
    this.role = role;
  }
}

module.exports = Context;
```
| Piece | Why |
|---|---|
| Role **and** schema share a name | The default `search_path` is `"$user", public`, so the role **automatically** sees its own schema first (topic 226). No `SET search_path` needed |
| `AUTHORIZATION %I` | Makes the role the schema's **owner**, so it can create tables there |
| `runner({...})` | Runs the migrations from code, **as the new role**, inside its schema |
| `noLock: true` | The tool's lock is **database-wide**, and different schemas can't clash (topic 228) |
| `process.env.DATABASE_URL = ...` | The lazy pool connects **as the role** on its first query |

> ⚠️ **Warning:** Roles are **cluster-wide**, not per database. Pick a distinctive prefix (`jest_`) so you never touch a real role.

> ⚠️ **Warning:** The admin connection needs `CREATEROLE` (a superuser like `postgres` has it).

> 🏆 **Golden Rule:** **One role plus one same-named schema equals a private database-like space**, created in a few lines of code.





## 🛡️ 230. Escaping Identifiers

**What it does:** Shows how to put a **name** (a role, a schema, a table) into SQL **safely**, with `pg-format`'s `%I` (identifier) and `%L` (literal).
**Why it is used:** Names **can't be passed as parameters** (`$1`), so the only other option, gluing strings, is an **SQL injection** hole.
**When to use it:** Any time a name or a value from outside is placed into a statement that can't take parameters (`CREATE ROLE`, `CREATE SCHEMA`, `DROP ...`).

**Analogy:** **Putting a stranger's name in quotes** on the form, so "John; delete everything" is read as one odd name, not as an instruction.

### Parameters can't hold names
```js
await client.query("CREATE SCHEMA $1", ["demo"]);
```
**Output:**
```
error: syntax error at or near "$1"
```
`$1` works for **values** in `SELECT`, `INSERT`, `UPDATE`, and `DELETE`. It never works for names, and not for `CREATE`, `DROP`, or `SET` either.

### The dangerous way: string gluing
```js
const name = "x; DROP TABLE users; --";
console.log(`CREATE SCHEMA ${name}`);
```
**Output:**
```
CREATE SCHEMA x; DROP TABLE users; --
```
Two statements. The second one **deletes a table**.

### The safe way: `pg-format`
| Placeholder | Means | Example result |
|---|---|---|
| `%I` | **Identifier**: quotes it when needed | `jest_ab12cd34`, or `"My Table"` |
| `%L` | **Literal** value: single quotes, escaped | `'O''Reilly'` |
| `%s` | A plain string, **unescaped** | Never use it for user input |

```bash
node -e "const f=require('pg-format'); console.log(f('CREATE ROLE %I WITH LOGIN PASSWORD %L', 'jest_ab12cd34', 'secret')); console.log(f('CREATE SCHEMA %I', 'x; DROP TABLE users; --')); console.log(f('%L', \"O'Reilly\"))"
```
**Output:**
```
CREATE ROLE jest_ab12cd34 WITH LOGIN PASSWORD 'secret'
CREATE SCHEMA "x; DROP TABLE users; --"
'O''Reilly'
```
The hostile name became **one quoted identifier**. At worst you get an odd schema name, never a second statement.

### The same tools exist inside PostgreSQL
```sql
SELECT quote_ident('users') AS plain, quote_ident('My Table') AS spaced,
       quote_ident('Users') AS capital, quote_ident('select') AS keyword,
       quote_literal('O''Reilly') AS literal;
```
**Output:**
```
 plain |  spaced    | capital | keyword |  literal
-------+------------+---------+---------+------------
 users | "My Table" | "Users" | "select" | 'O''Reilly'
(1 row)
```
Uppercase letters, spaces, and reserved words all force quotes (topic 4). `format('CREATE SCHEMA %I', name)` does the same in SQL.

### Apply it
| Where | Use |
|---|---|
| `CREATE ROLE`, `CREATE SCHEMA`, `DROP SCHEMA`, `DROP ROLE` | `format(...)` with `%I` and `%L` |
| `WHERE id = $1` and other values | **Parameters**, as always |

> ⚠️ **Warning:** `%s` and template strings do **no** escaping. Use `%I` or `%L`.

> ⚠️ **Warning:** Our role names are random hex, so they're safe anyway. Escape **regardless**, because the habit protects the code that copies this pattern later.

> 🏆 **Golden Rule:** **Values go in parameters. Names go through `%I`.** Never glue either one into a string.






## 🧰 231. Test Helpers

**What it does:** Wraps the `Context` into one **helper** (`useTestContext`) that registers the setup and teardown hooks, so each test file needs **one line**.
**Why it is used:** Without it, every file repeats the same `beforeAll`, `beforeEach`, and `afterAll` code, and one file will forget something.
**When to use it:** As soon as two test files need the same setup.

**Analogy:** A **template** for a recipe card. Every card starts with the same steps, and you only write what's different.

### Add two methods to `Context`
```js
const pool = require("../../src/pool");

// inside class Context:
async reset() {
  await pool.query("TRUNCATE users RESTART IDENTITY");
}

async close() {
  // written in topic 232
}
```
(Put the `require` at the top of `context.js`.)

### `test/helpers/use-test-context.js`
```js
const Context = require("./context");

module.exports = function useTestContext() {
  let ctx;

  beforeAll(async () => {
    ctx = await Context.build();
  }, 30000);

  beforeEach(async () => {
    await ctx.reset();
  });

  afterAll(async () => {
    await ctx.close();
  });

  return () => ctx;
};
```
| Hook | Does |
|---|---|
| `beforeAll` | Builds the role and schema and migrates (**once per file**) |
| `beforeEach` | Empties the table (**before every test**) |
| `afterAll` | Cleans up (topic 232) |
| `30000` | A 30 second limit, because migrations can take over Jest's default 5 |

Calling `useTestContext()` at the **top level** of a test file registers the hooks for that file.

### A test file, now very short
`test/users.test.js`:
```js
const request = require("supertest");
const app = require("../src/app");
const UserRepo = require("../src/repos/user-repo");
const useTestContext = require("./helpers/use-test-context");

useTestContext();

describe("POST /users", () => {
  it("creates a user", async () => {
    const start = await UserRepo.count();

    const res = await request(app).post("/users").send({ username: "testuser", bio: "hi" }).expect(201);

    expect((await UserRepo.count()) - start).toBe(1);
    expect(res.body).toMatchObject({ username: "testuser", bio: "hi" });
  });

  it("rejects a duplicate username and saves nothing", async () => {
    await UserRepo.insert("dupe", null);
    const start = await UserRepo.count();

    await request(app).post("/users").send({ username: "dupe" }).expect(409);

    expect(await UserRepo.count()).toBe(start);
  });
});
```
The old `beforeEach(TRUNCATE)` and `afterAll(pool.end)` lines are gone. The helper does them.

### Other helpers worth having
| Helper | Idea |
|---|---|
| `createUser(name)` | Insert a user and return it, so tests don't repeat setup |
| `ctx.role` | The schema name, for debugging |
| `resetAll()` | `TRUNCATE` several tables as the schema grows |

> ⚠️ **Warning:** `useTestContext()` must be called at the **top level** of the file, not inside `it` or `describe` blocks that run later.

> ⚠️ **Warning:** When you add tables, update `reset()`. A table that isn't truncated carries rows between tests.

> 🏆 **Golden Rule:** **Put shared setup in one helper, and keep each test file about the behavior it checks.**












## 🧹 232. Cleaning up Schemas and Roles

**What it does:** Implements `Context.close()` (drop the schema and the role after the tests), and adds a **sweeper** that removes **leftovers from crashed runs**.
**Why it is used:** Each run creates a role and a schema per file. Without cleanup, your test database fills up with debris.
**When to use it:** From the first run.

**Analogy:** A **hotel housekeeping round**: empty every room after checkout, and once a day, sweep any room a guest left without checking out.

### `Context.close()`
Add `format` and `Client` imports (already in `context.js`), then:
```js
async close() {
  await pool.end();                                        // 1. stop using the role

  const admin = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  await admin.connect();
  await admin.query(format("DROP SCHEMA %I CASCADE", this.role));   // 2. tables first
  await admin.query(format("DROP ROLE %I", this.role));             // 3. then the role
  await admin.end();
}
```
| Order | Why |
|---|---|
| Close the pool first | No open sessions as the role |
| Drop the **schema** before the **role** | A role can't be dropped while it still **owns** objects |
| `CASCADE` | Removes the tables inside the schema |

### The sweeper: `test/global-setup.js`
A crash or `Ctrl + C` skips `afterAll`, so clear old debris **before every run**:
```js
require("./helpers/load-test-env");
const { Client } = require("pg");
const format = require("pg-format");

module.exports = async () => {
  const admin = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  await admin.connect();

  const schemas = await admin.query("SELECT nspname FROM pg_namespace WHERE nspname LIKE 'jest\\_%'");
  for (const { nspname } of schemas.rows) {
    await admin.query(format("DROP SCHEMA %I CASCADE", nspname));
  }

  const roles = await admin.query("SELECT rolname FROM pg_roles WHERE rolname LIKE 'jest\\_%'");
  for (const { rolname } of roles.rows) {
    await admin.query(format("DROP ROLE %I", rolname));
  }

  await admin.end();
};
```
`\\_` stops `_` from acting as a wildcard (topic 11), so only names that **start with `jest_`** match.

### Remove the old topic 228 pieces
```sql
DROP SCHEMA IF EXISTS test_1, test_2 CASCADE;
```
**Output:**
```
DROP SCHEMA
```
Also **delete** `test/setup-after-env.js` and `test/schema.test.js`, and set the Jest config to:
```json
"jest": {
  "testEnvironment": "node",
  "globalSetup": "./test/global-setup.js",
  "setupFiles": ["./test/setup-env.js"]
}
```
`setup-env.js` now only needs `require("./helpers/load-test-env");` (the `DB_SCHEMA` line is gone).

### Check for leftovers
```sql
SELECT
  (SELECT COUNT(*) FROM pg_namespace WHERE nspname LIKE 'jest\_%') AS schemas,
  (SELECT COUNT(*) FROM pg_roles WHERE rolname LIKE 'jest\_%') AS roles;
```
**Output (after a clean run):**
```
 schemas | roles
---------+-------
       0 |     0
(1 row)
```
To list stragglers by hand, `\dn jest_*` shows schemas, and `\du jest_*` shows roles.

### Common errors
| Message | Cause |
|---|---|
| `role "jest_..." cannot be dropped because some objects depend on it` | You dropped the role before its schema |
| `schema "jest_..." does not exist` | A crashed run already cleaned it |
| `permission denied to create role` | The admin user lacks `CREATEROLE` |

> ⚠️ **Warning:** **The sweeper drops every `jest_%` role and schema.** Keep that prefix reserved for tests, and run tests only on a database whose name ends in `_test`.

> ⚠️ **Warning:** Running two `npm test` commands at once means the **second sweeper deletes the first run's schemas**. Run one at a time.

> 🏆 **Golden Rule:** **Clean up after each file, and sweep before each run.** Cleanup handles success, and the sweeper handles crashes.











## 🏁 233. Finally... Parallel Tests! (Final Lecture)

**What it does:** Runs the whole suite **in parallel**, proves that the files can't interfere with each other, and sums up the testing section.
**Why it is used:** This is the payoff: fast tests that **don't flake**.
**When to use it:** Every time you run `npm test`.

**Analogy:** A restaurant where **every cook has their own station**. Cooking at once is fast, and nobody grabs anyone else's onions.

### Update the demo files from topic 223
`test/parallel-a.test.js` (and `parallel-b.test.js`, with `user_b`):
```js
const UserRepo = require("../src/repos/user-repo");
const useTestContext = require("./helpers/use-test-context");

useTestContext();

it("a: sees only its own user", async () => {
  await UserRepo.insert("user_a", null);
  await new Promise((resolve) => setTimeout(resolve, 200));
  const names = (await UserRepo.find()).map((u) => u.username);
  expect(names).toEqual(["user_a"]);
});
```
They used to fail together. Now each gets its own schema.

### Add one test that proves the isolation
`test/context.test.js`:
```js
const pool = require("../src/pool");
const useTestContext = require("./helpers/use-test-context");

useTestContext();

it("runs as a private role in its own schema", async () => {
  const { rows } = await pool.query("SELECT current_user AS who, current_schema() AS schema");
  expect(rows[0].who).toBe(rows[0].schema);
  expect(rows[0].who).toMatch(/^jest_/);
});
```

### Run it in parallel
```bash
npx jest --maxWorkers=4
```
**Output (shape; timings will differ):**
```
 PASS  test/parallel-a.test.js
 PASS  test/parallel-b.test.js
 PASS  test/context.test.js
 PASS  test/users.test.js

Test Suites: 4 passed, 4 total
Tests:       5 passed, 5 total
Time:        2.1 s
```
Run it **ten times**. It passes every time. Then check for debris (topic 232): `0` schemas and `0` roles.

### The testing section in one table
| Topic | Problem | Solution |
|---|---|---|
| 217 | Why test? | Arrange, act, assert, with Jest and Supertest |
| 218 | Does it really save? | Assert on the **database** (counts), not only the reply |
| 219 | Tests deleting real data | A separate `_test` database with a name check |
| 220 | Jest never exits | `pool.end()` after tests |
| 221 | Mixing environments | One database and env file per purpose |
| 222 | Hidden assumptions | Create what you need, or ignore the rest |
| 223 | Parallel files clash | Don't share mutable data |
| 224 to 227 | How to isolate | Schemas, search paths, and routing |
| 229 | One private space per file | A random **role plus schema**, migrated in code |
| 230 | Names in SQL | `pg-format` `%I` and `%L` |
| 231 | Repeated setup | A `useTestContext()` helper |
| 232 | Debris | `close()` plus a sweeper |
| **233** | **Slow, flaky runs** | **Parallel files, private schemas** |

### The finished layout
```
test/
├── global-setup.js            ← sweeps leftover jest_* schemas and roles
├── setup-env.js               ← loads .env.test (with the _test safety check)
├── helpers/
│   ├── load-test-env.js
│   ├── context.js             ← build, reset, close
│   └── use-test-context.js    ← one line per test file
├── context.test.js
├── parallel-a.test.js
├── parallel-b.test.js
└── users.test.js
```

### Costs and options
| Cost | Detail | Option |
|---|---|---|
| Migrations run **once per file** | About a second each, which adds up with many files | Share one schema **per worker** (topic 228), with `TRUNCATE` between tests |
| Roles are cluster-wide | They appear in `\du` while a run is active | Keep the `jest_` prefix |
| A new migration needs nothing extra | The runner reads the `migrations/` folder every time | None |

### Habits to keep
| Habit | Why |
|---|---|
| `npm test` before every commit | Catch breakage early |
| Run tests in CI against a throwaway database | Same safety as locally |
| Test the **failure** paths too | The constraints are part of the behavior (topic 218) |
| A flaky test is a bug | Find the shared state, never re-run until it passes |

> ⚠️ **Warning:** `--maxWorkers` higher than your CPU count doesn't help, and every worker needs database connections. Check `max_connections` on a busy server.

> ⚠️ **Warning:** Never point `ADMIN_DATABASE_URL` at a real database. The `_test` name check is your seatbelt.

> 🏆 **Golden Rule:** **Give every test file its own private world, and tests can run side by side.** Fast, repeatable, and trustworthy.


DATABASE_URL=postgres://postgres:password@localhost:5433/socialnetwork-test
