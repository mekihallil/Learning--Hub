## 🔒 180. What are Transactions Used For

**What it does:** A **transaction** groups several statements into **one all-or-nothing unit**. Either every change is saved, or none are.
**Why it is used:** Some jobs need **several** changes to stay consistent. Moving money means subtracting from one account **and** adding to another. If only the first happens, money vanishes.
**When to use it:** Any time two or more writes **must succeed together**.

**Analogy:** A **bank teller's transfer slip**. Both lines are filled in, or the slip is torn up. Nothing is ever half-done.

### The commands
| Command | Meaning |
|---|---|
| `BEGIN` | Start a transaction |
| `COMMIT` | Save every change made since `BEGIN` |
| `ROLLBACK` | Throw away every change made since `BEGIN` |

### ACID: what a transaction guarantees
| Letter | Word | Meaning |
|---|---|---|
| **A** | Atomicity | All the changes happen, or none do |
| **C** | Consistency | Constraints still hold afterwards (topics 95 to 104) |
| **I** | Isolation | Other users don't see **half-finished** work |
| **D** | Durability | Once `COMMIT` returns, the data survives a crash |

### Where you've already used them
Every `BEGIN` ... `ROLLBACK` test since topic 18 was a transaction. Even a single statement runs in its own tiny transaction (**autocommit**).

### Real uses
| Job | Changes that must go together |
|---|---|
| Transfer money | Subtract from A, add to B |
| Place an order | Create the order, its items, and reduce the stock |
| Sign up a user | Create the user and the profile row |
| Delete a post by hand | Remove the comments, likes, and the post |

> ⚠️ **Warning:** A transaction protects against **half-done** work, not against a **wrong** plan. A transfer to the wrong account still commits fine.

> 🏆 **Golden Rule:** **If two writes must both happen or both not happen, put them in one transaction.**




## 🧪 181. Some Sample Data

**What it does:** Builds a small `accounts` table, then shows what goes wrong **without** a transaction, so the fix is obvious.
**Why it is used:** The problem is easy to read about and hard to believe until you watch money disappear.
**When to use it:** Before topic 182, to have the same data as the outputs.

**Analogy:** Two **piggy banks**. Taking a coin out of one and then dropping the other on the floor leaves a coin missing.

### Create and fill the table
```sql
\c social_app

DROP TABLE IF EXISTS accounts;

CREATE TABLE accounts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE,
  balance INTEGER NOT NULL CHECK (balance >= 0)
);

INSERT INTO accounts (name, balance) VALUES ('Alyson', 100), ('Gia', 100);

SELECT * FROM accounts ORDER BY id;
```
**Output:**
```
DROP TABLE
CREATE TABLE
INSERT 0 2
 id |  name  | balance
----+--------+---------
  1 | Alyson |     100
  2 | Gia    |     100
(2 rows)
```
The `CHECK` stops a balance going below zero (topic 102). The total is **200**.

### The problem: no transaction
Move 50 from Alyson to Gia, where the **second** statement has a typo (`balanc`):
```sql
UPDATE accounts SET balance = balance - 50 WHERE name = 'Alyson';
UPDATE accounts SET balance = balanc + 50 WHERE name = 'Gia';
```
**Output:**
```
UPDATE 1
ERROR:  column "balanc" does not exist
LINE 1: UPDATE accounts SET balance = balanc + 50 WHERE name = 'Gia';
                                      ^
HINT:  Perhaps you meant to reference the column "accounts.balance".
```
```sql
SELECT SUM(balance) AS total FROM accounts;
```
**Output:**
```
 total
-------
   150
(1 row)
```
Alyson lost 50 and Gia gained nothing, so **50 vanished**. The first statement was already saved (autocommit) before the second failed.

### Reset for the next topics
```sql
TRUNCATE accounts RESTART IDENTITY;
INSERT INTO accounts (name, balance) VALUES ('Alyson', 100), ('Gia', 100);
```
**Output:**
```
TRUNCATE TABLE
INSERT 0 2
```

> ⚠️ **Warning:** Errors aren't only typos. A crash, a lost connection, or a failed constraint between two statements causes the same half-done state.

> 🏆 **Golden Rule:** **Autocommit saves each statement immediately.** Multi-step changes need an explicit transaction.




## 🔓 182. Opening and Closing Transactions

**What it does:** Shows how to **open** (`BEGIN`) and **close** (`COMMIT` or `ROLLBACK`) a transaction, using the transfer from topic 181.
**Why it is used:** Between `BEGIN` and the end, nothing is permanent. You choose to keep the work or throw it away.
**When to use it:** Every multi-step change.

**Analogy:** Writing in **pencil** until you press "save." `COMMIT` inks it in, and `ROLLBACK` erases it all.

### A successful transfer
```sql
BEGIN;

UPDATE accounts SET balance = balance - 50 WHERE name = 'Alyson';
UPDATE accounts SET balance = balance + 50 WHERE name = 'Gia';

COMMIT;
```
**Output:**
```
BEGIN
UPDATE 1
UPDATE 1
COMMIT
```
```sql
SELECT name, balance FROM accounts ORDER BY id;
```
**Output:**
```
  name  | balance
--------+---------
 Alyson |      50
 Gia    |     150
(2 rows)
```

### Changing your mind: `ROLLBACK`
```sql
BEGIN;

UPDATE accounts SET balance = balance - 50 WHERE name = 'Alyson';
SELECT name, balance FROM accounts WHERE name = 'Alyson';

ROLLBACK;

SELECT name, balance FROM accounts WHERE name = 'Alyson';
```
**Output:**
```
BEGIN
UPDATE 1
  name  | balance
--------+---------
 Alyson |       0
(1 row)

ROLLBACK
  name  | balance
--------+---------
 Alyson |      50
(1 row)
```
Inside the transaction **you** see `0`. After `ROLLBACK`, it's back to `50`.

### A constraint failure stops the whole transfer
```sql
BEGIN;
UPDATE accounts SET balance = balance - 80 WHERE name = 'Alyson';
```
**Output:**
```
BEGIN
ERROR:  new row for relation "accounts" violates check constraint "accounts_balance_check"
DETAIL:  Failing row contains (1, Alyson, -30).
```
The transaction is now **aborted** (topic 184), so end it with `ROLLBACK;`.

### Other spellings
| Same as | Alternative |
|---|---|
| `BEGIN` | `START TRANSACTION` |
| `COMMIT` | `END` or `COMMIT TRANSACTION` |
| `ROLLBACK` | `ABORT` |

### Spot an open transaction in `psql`
The prompt changes:
```
social_app=#     ← no transaction
social_app=*#    ← inside an open transaction
social_app=!#    ← inside a FAILED transaction
```

### Who can see uncommitted work?
**Only you.** With two terminals open:

| Terminal 1 | Terminal 2 |
|---|---|
| `BEGIN;` | |
| `UPDATE accounts SET balance = 0 WHERE name = 'Gia';` | |
| | `SELECT balance FROM accounts WHERE name = 'Gia';` shows **150** (the old value) |
| `COMMIT;` | |
| | The same `SELECT` now shows **0** |

That's **isolation** (the `I` in ACID). Put Gia back with `UPDATE accounts SET balance = 150 WHERE name = 'Gia';`.

### In your Next.js app
Prisma wraps several writes in one transaction:
```tsx
await db.$transaction([
  db.account.update({ where: { name: "Alyson" }, data: { balance: { decrement: 50 } } }),
  db.account.update({ where: { name: "Gia" }, data: { balance: { increment: 50 } } }),
]);
```
Check the Prisma docs for your version.

> ⚠️ **Warning:** **Close every transaction.** One left open holds locks and blocks other users.

> ⚠️ **Warning:** Some commands can't run inside a transaction block, such as `CREATE DATABASE` and `CREATE INDEX CONCURRENTLY`.

> 🏆 **Golden Rule:** **`BEGIN`, do the work, then `COMMIT` or `ROLLBACK`.** Nothing is permanent until `COMMIT`.




## 💥 183. Transaction Cleanup on Crash

**What it does:** Shows that if a connection **dies mid-transaction**, Postgres **rolls the work back automatically**. Half-done changes never survive a crash.
**Why it is used:** You don't have to write recovery code. Atomicity holds even when things go wrong.
**When to use it:** Understand it so you can trust transactions, and to spot **stuck** ones.

**Analogy:** A **pencil sketch** left on a desk when the power goes out. When the lights return, the sketch is blank, because only inked work was saved.

### Try it with two terminals
Start from `Alyson 100`, `Gia 100` (topic 181).

**Terminal 1:** open a transaction, change something, and **don't finish**:
```sql
BEGIN;
UPDATE accounts SET balance = balance - 50 WHERE name = 'Alyson';
SELECT pg_backend_pid();
```
**Output (your number differs):**
```
 pg_backend_pid
----------------
          48213
(1 row)
```
**Terminal 2:** the open transaction shows up:
```sql
SELECT pid, state FROM pg_stat_activity WHERE datname = 'social_app' AND pid <> pg_backend_pid();
```
**Output:**
```
  pid  |        state
-------+---------------------
 48213 | idle in transaction
(1 row)
```
Now **kill** Terminal 1's connection, as a crash would:
```sql
SELECT pg_terminate_backend(48213);
SELECT balance FROM accounts WHERE name = 'Alyson';
```
**Output:**
```
 pg_terminate_backend
----------------------
 t
(1 row)

 balance
---------
     100
(1 row)
```
The `-50` never became permanent. Terminal 1's next command fails with `FATAL: terminating connection due to administrator command`.

### What really happens
| Event | Result |
|---|---|
| Connection drops, or the app crashes, before `COMMIT` | The transaction is **rolled back** |
| The whole server crashes | On restart, Postgres replays the **write-ahead log (WAL)** and undoes unfinished work |
| `COMMIT` already returned | The data is **durable**, and survives a crash |

**Why it's cheap:** changes aren't edited in place. They're **new row versions** (topic 143), and an uncommitted version is simply ignored. `VACUUM` removes it later (topic 144).

### The real danger: transactions that never end
```sql
SELECT pid, state, now() - xact_start AS open_for
FROM pg_stat_activity
WHERE state = 'idle in transaction'
ORDER BY open_for DESC;
```
Anything listed for **minutes** is a forgotten transaction. It holds locks and stops `VACUUM` from cleaning up. A safety net:
```sql
SET idle_in_transaction_session_timeout = '30s';
```
Postgres then ends sessions that sit idle inside a transaction for that long.

> ⚠️ **Warning:** **`pg_terminate_backend` is for experiments and emergencies.** It kills a connection immediately.

> ⚠️ **Warning:** A web app that opens a transaction and **waits** (for a user, or an API call) is a classic cause of stuck locks. Keep transactions **short**.

> 🏆 **Golden Rule:** **Nothing counts until `COMMIT`.** Crashes, disconnects, and errors all undo unfinished work for you.




## 🚧 184. Closing Aborted Transactions

**What it does:** When a statement **fails inside a transaction**, the whole transaction becomes **aborted**. Every later command is refused until you end it with `ROLLBACK`. **Savepoints** let you recover partway.
**Why it is used:** The error `current transaction is aborted` confuses everyone at first. Once you know the rule, it's simple.
**When to use it:** Whenever a transaction hits an error.

**Analogy:** A **spoiled recipe**. Once a step goes wrong, the kitchen refuses new steps until you clear the counter.

### The aborted state
```sql
BEGIN;
UPDATE accounts SET balance = balance - 50 WHERE name = 'Alyson';
UPDATE accounts SET balance = balanc + 50 WHERE name = 'Gia';
```
**Output:**
```
BEGIN
UPDATE 1
ERROR:  column "balanc" does not exist
```
Even a harmless `SELECT` is now refused:
```sql
SELECT * FROM accounts;
```
**Output:**
```
ERROR:  current transaction is aborted, commands ignored until end of transaction block
```
The prompt shows `!` (topic 182). Close it:
```sql
ROLLBACK;
SELECT name, balance FROM accounts ORDER BY id;
```
**Output:**
```
ROLLBACK
  name  | balance
--------+---------
 Alyson |     100
 Gia    |     100
(2 rows)
```
The failed transfer left **no trace**, including Alyson's first update.

### `COMMIT` on an aborted transaction is a rollback
```sql
COMMIT;
```
**Output:**
```
ROLLBACK
```
Postgres never saves a failed transaction. It reports `ROLLBACK` instead.

### Recover partway with a savepoint
A **savepoint** is a bookmark inside a transaction:
```sql
BEGIN;
UPDATE accounts SET balance = balance - 50 WHERE name = 'Alyson';

SAVEPOINT before_credit;
UPDATE accounts SET balance = balanc + 50 WHERE name = 'Gia';   -- fails
ROLLBACK TO before_credit;                                       -- back to the bookmark

UPDATE accounts SET balance = balance + 50 WHERE name = 'Gia';   -- the corrected step
COMMIT;
```
**Output:**
```
BEGIN
UPDATE 1
SAVEPOINT
ERROR:  column "balanc" does not exist
ROLLBACK
UPDATE 1
COMMIT
```
```sql
SELECT name, balance FROM accounts ORDER BY id;
```
**Output:**
```
  name  | balance
--------+---------
 Alyson |      50
 Gia    |     150
(2 rows)
```
`ROLLBACK TO` undid only the work **after** the savepoint, and the transaction became usable again.

### Cheat sheet
| State | Prompt | What works |
|---|---|---|
| No transaction | `=#` | Anything (autocommit) |
| In a transaction | `=*#` | Anything, ending with `COMMIT` or `ROLLBACK` |
| **Aborted** | `=!#` | **Only** `ROLLBACK`, `COMMIT` (acts as rollback), or `ROLLBACK TO savepoint` |

| You want | Write |
|---|---|
| Bookmark | `SAVEPOINT name;` |
| Undo back to it | `ROLLBACK TO name;` |
| Forget the bookmark | `RELEASE SAVEPOINT name;` |

### In app code
Catch the error, `ROLLBACK`, and show a friendly message (topic 68). ORMs like Prisma roll back for you when the callback throws.

### Reset the table for later
```sql
UPDATE accounts SET balance = 100;
```
**Output:**
```
UPDATE 2
```

> ⚠️ **Warning:** **In an aborted transaction, you can't continue.** Retry the **whole** transaction after `ROLLBACK`.

> ⚠️ **Warning:** Savepoints cost a little each time, so don't wrap every statement in one.

> 🏆 **Golden Rule:** **One error aborts the transaction.** `ROLLBACK` clears it, and a savepoint lets you step back instead of starting over.



## 📖 185. A Story on Migrations

**What it does:** Tells a story about what goes wrong when you change a database **by hand**, and why **migrations** exist.
**Why it is used:** Migrations feel like extra paperwork until you've seen the problem they solve.
**When to use it:** As the "why" before the "how" in topics 186 to 188.

**Analogy:** A group of builders all **remodeling the same house** without a shared plan. One adds a wall, another moves a door, and nobody knows the current layout.

### The story
| Day | What happens |
|---|---|
| 1 | Sam's app stores a post's location as two columns, `lat` and `lng` (topic 119) |
| 2 | Sam decides one `location` column is better. He opens pgAdmin on his laptop and **edits the table by hand**. His code now reads `location` |
| 3 | Priya pulls Sam's code. Her database still has `lat` and `lng`, so every post page crashes: `column "location" does not exist` |
| 4 | Sam deploys to **production**. The live database was never changed, so the **live site breaks** |
| 5 | Someone adds the column in production by hand, but **forgets to copy the old coordinates**. Every post loses its location |
| 6 | A new teammate sets up the project. Nobody can say which changes the database needs, in what order |

### What went wrong
| Problem | Why it hurt |
|---|---|
| The change was **not recorded** | Nobody could repeat it |
| Code and database **drifted apart** | The app expected a column that wasn't there |
| Each copy of the database (laptops, staging, production) was **different** | "It works on my machine" |
| Existing **data** wasn't moved | Real information was lost |
| There was **no undo** | A mistake in production was permanent |

### The fix in one sentence
Write every schema change as a **small, numbered file** that lives in **Git**, and let a **tool** run the files, **in order**, **once each**, on every database.

### The same story, with migrations
| Day | What happens |
|---|---|
| 2 | Sam writes `002_add_location.sql`, commits it, and pushes |
| 3 | Priya pulls, runs the migration tool, and her database matches |
| 4 | The deploy runs the migration **before** the new code starts |
| 5 | The same file moves the old coordinates into the new column |
| 6 | The new teammate runs all migrations and gets the exact current schema |

> ⚠️ **Warning:** The story isn't only about teams. **Future you** is also a teammate who has forgotten what you did.

> 🏆 **Golden Rule:** **Never change a shared database by hand.** Write a migration, commit it, and run it everywhere.






## 📄 186. Migration Files

**What it does:** A **migration file** is a small, numbered file holding **one schema change**, usually with an **up** part (apply it) and a **down** part (undo it).
**Why it is used:** The files are the **history** of your database, in order, stored in Git next to your code.
**When to use it:** Every time the schema changes: a new table, a new column, an index, a constraint, or moving data.

**Analogy:** **Numbered steps in a recipe.** Anyone following steps 1, 2, 3 in order ends up with the same dish.

### What a migration folder looks like
```
migrations/
├── 001_create_users.sql
├── 002_create_posts.sql
└── 003_posts_location.sql
```
| Part of the name | Why |
|---|---|
| **Number or timestamp** | Sets the **order** (`001` or `20261215103000`) |
| **Short description** | Says what it does |

### One migration: up and down
`003_posts_location.sql` replaces `lat` and `lng` with one `location` column (the story from topic 185):
```sql
-- UP
ALTER TABLE posts ADD COLUMN location POINT;
UPDATE posts SET location = POINT(lng, lat) WHERE lat IS NOT NULL;
ALTER TABLE posts DROP COLUMN lat, DROP COLUMN lng;

-- DOWN
ALTER TABLE posts ADD COLUMN lat DOUBLE PRECISION, ADD COLUMN lng DOUBLE PRECISION;
UPDATE posts SET lng = location[0], lat = location[1] WHERE location IS NOT NULL;
ALTER TABLE posts DROP COLUMN location;
```
The middle line of **up** is the **data migration**. It copies the old coordinates over, so nothing is lost (the mistake on day 5).

### Try the first half safely
```sql
BEGIN;

ALTER TABLE posts ADD COLUMN location POINT;
UPDATE posts SET location = POINT(lng, lat) WHERE lat IS NOT NULL;

SELECT id, location FROM posts WHERE location IS NOT NULL;

ROLLBACK;
```
**Output (with the seed from topic 135):**
```
BEGIN
ALTER TABLE
UPDATE 1
 id |   location
----+---------------
  1 | (139.69,35.68)
(1 row)

ROLLBACK
```
`POINT(x, y)` stores longitude then latitude. `ROLLBACK` removed the column again, so your schema is unchanged.

### How a tool tracks what has run
It keeps a small table of **applied migrations**:
```
 name                  |        run_at
-----------------------+-----------------------
 001_create_users      | 2026-12-01 09:00:00+00
 002_create_posts      | 2026-12-01 09:00:01+00
```
The tool compares that table with the folder, and runs only the **pending** files: `003_posts_location`.

### Rules for migration files
| Rule | Why |
|---|---|
| **One change per file** | Easy to review, and easy to undo |
| **Never edit a file that already ran** | Other databases have run the **old** version. Write a **new** migration instead |
| **Make them run in order** | Later files may depend on earlier ones |
| **Run each in a transaction** when you can | A failure leaves the schema untouched (topics 180 to 184) |
| **Include the data** that must move | A schema-only change can lose information |
| **Commit them with the code** that needs them | Code and schema stay in sync |

### Up and down
| Part | Job |
|---|---|
| **Up** | Applies the change |
| **Down** | Reverses it. Not every change can be reversed, such as a dropped column whose data is gone |

> ⚠️ **Warning:** A destructive migration (`DROP COLUMN`, `DROP TABLE`) **deletes data for good**. A down migration can recreate the column, but not the lost values. Take a backup first (topic 136).

> ⚠️ **Warning:** `CREATE INDEX CONCURRENTLY` can't run inside a transaction. Some tools need a special setting for it.

> 🏆 **Golden Rule:** **One small, numbered, never-edited file per change.** The folder of files **is** the history of your database.





## ✅ 187. Issues Solved by Migrations

**What it does:** Lists the problems from the story in topic 185, and shows exactly **which feature of migrations fixes each one**.
**Why it is used:** It turns "migrations are good practice" into specific, checkable benefits.
**When to use it:** To justify migrations to a team, or to check what you're missing.

**Analogy:** A **shared logbook** on a ship: every repair is written down, in order, signed, and available to everyone aboard.

### Problem and fix
| Problem (topic 185) | How migrations solve it |
|---|---|
| Changes weren't **recorded** | Every change is a file in **Git**, with an author and a date |
| Laptop, staging, and production **drifted apart** | Everyone runs the **same files, in the same order** |
| Code expected a column that wasn't there | Migrations run **with the deploy**, before the new code starts |
| **Data** was lost in a restructure | A migration can **move data** as part of the change |
| **No undo** | A down migration (or restoring from a backup) |
| A new teammate couldn't set up the project | Run all migrations on an empty database to get the **current schema** |
| Nobody knew what had run **where** | The tool's tracking table says exactly which migrations were applied |
| Two people changed the same thing | Conflicts show up in **Git review**, not in production |

### More benefits
| Benefit | Detail |
|---|---|
| **Reviewable** | A teammate reads the SQL in a pull request before it runs |
| **Repeatable** | Rebuild any environment from scratch, like `schema.sql` in topic 136, but with history |
| **Testable** | Run the migrations against a **copy** of production first |
| **Safer deploys** | The tool refuses to run a migration twice |

### What migrations do **not** solve
| Still your job | Why |
|---|---|
| **Slow migrations** | An `ALTER TABLE` on a huge table can lock it. Plan the change |
| **Bad migrations** | A migration can still be wrong. Test it |
| **Old and new code running together** | During a deploy, the old code may meet the new schema (see below) |
| **Backups** | A migration isn't a backup (topic 136) |

### A safe pattern for risky changes
Split one risky change into **steps across deploys** so old and new code both keep working:
| Deploy | Change |
|---|---|
| 1 | Add the new column `location` (nullable) |
| 2 | Code writes **both** old and new columns, and a migration copies old data across |
| 3 | Code reads only the new column |
| 4 | A final migration drops `lat` and `lng` |

> ⚠️ **Warning:** Dropping or renaming a column in the same deploy that stops using it can crash the **old** code still running during the rollout.

> ⚠️ **Warning:** A migration run by hand on production, **outside** the tool, brings back the drift problem. Always go through the tool.

> 🏆 **Golden Rule:** **Migrations make the schema history visible, repeatable, and reviewable.** They don't make a bad change safe, so still test them.






## 📚 188. A Few Notes on Migrations Libraries

**What it does:** You don't write the tool that runs migrations. A **migration library** does the numbering, the ordering, the tracking, and the running. This topic compares the common ones, and shows the workflow for **Prisma**, which your Next.js project uses.
**Why it is used:** Picking a tool that fits your stack saves you from writing your own, which is a classic source of bugs.
**When to use it:** At the start of any project, and when moving to a new stack.

**Analogy:** A **moving company**. You decide what goes where, and they handle the boxes, the order, and the checklist.

### What every migration library does
| Job | Meaning |
|---|---|
| **Create** a numbered file | `create add-location` |
| **Track** what has run | A table in your database |
| **Run** pending files **in order** | `up` |
| **Reverse** the last one (some tools) | `down` |
| **Refuse** to run a file twice | Safe to re-run the command |

### Common choices
| Tool | Language or ecosystem | Migrations written in | Notes |
|---|---|---|---|
| **Prisma Migrate** | Node and TypeScript | Plain **SQL**, generated from your schema file | Your stack. No automatic down files |
| **node-pg-migrate** | Node and PostgreSQL | JavaScript, or plain SQL | Has `up` and `down` |
| **Knex** | Node | JavaScript | Query builder plus migrations |
| **Drizzle Kit** | Node and TypeScript | SQL generated from TypeScript schemas | Works with the Drizzle ORM |
| **Flyway** | Java (works with any language) | SQL files | Version numbers in file names |
| **Liquibase** | Java (works with any language) | XML, YAML, or SQL | Very feature-rich |
| **Sqitch** | Language-neutral | SQL | Dependency-based, with verify scripts |
| **Alembic** | Python | Python | Used with SQLAlchemy |
| **Rails and Django** | Ruby, Python | Their own DSL | Built into the framework |
| **golang-migrate** | Go (and a CLI) | Plain SQL | Simple up and down files |

### The Prisma workflow (your project)
```bash
# Development: compare schema.prisma with the database,
# write a new SQL migration, and apply it
npx prisma migrate dev --name add_post_location

# Write the SQL but don't run it, so you can edit it (add data moves, CHECK constraints)
npx prisma migrate dev --create-only --name add_checks

# Production and CI: apply pending migrations, never create new ones
npx prisma migrate deploy

# See what has run, and what hasn't
npx prisma migrate status
```
| What you get | Where |
|---|---|
| One folder per migration | `prisma/migrations/20261215103000_add_post_location/migration.sql` |
| A tracking table | `_prisma_migrations` in your database |

Open the generated `migration.sql` and **read it** before you commit. Prisma's schema file can't express `CHECK` constraints, partial indexes, or data moves, so add them by hand in a `--create-only` migration (topic 104).

### A plain-SQL tool: node-pg-migrate
```bash
npm install node-pg-migrate pg
npx node-pg-migrate create add-post-location
```
This creates a file under `migrations/` with an `up` and a `down` function. You then run:
```bash
npx node-pg-migrate up
npx node-pg-migrate down
```
It reads the database address from the `DATABASE_URL` environment variable.

### How to choose
| Your situation | Choose |
|---|---|
| Next.js with Prisma (this course's path) | **Prisma Migrate** |
| Node, and you want to write SQL yourself | **node-pg-migrate** or Knex |
| A team across many languages | **Flyway** or Liquibase |
| You want pure SQL files and a simple CLI | **golang-migrate** or Sqitch |
| Python, Rails, or Django | The framework's built-in tool |

### Habits that apply to every tool
| Habit | Why |
|---|---|
| **Don't edit a migration that has run** | Other databases already ran the old version |
| **Never mix tools** on one database | Two trackers will disagree |
| **Run migrations in CI and deploys**, not by hand | One consistent path |
| **Test on a copy of production data** | Real data finds real problems |
| **Back up before risky migrations** (topic 136) | A down file can't restore deleted data |

> ⚠️ **Warning:** `prisma migrate dev` can **reset** your development database if it detects drift, and it asks first. **Never run it against production**. Use `prisma migrate deploy` there.

> ⚠️ **Warning:** Commands, folder names, and defaults change between versions (Prisma 7 changed its configuration, for example). Check each tool's docs.

> 🏆 **Golden Rule:** **Pick one migration tool, keep every schema change in its files, and run them the same way everywhere.** For your stack that means Prisma Migrate, plus hand-edited SQL for what the schema file can't express.




## 🏗️ 189. Project Creation

**What it does:** Sets up a small Node.js project with **node-pg-migrate** (topic 188), and a **new empty database** to run migrations against.
**Why it is used:** You need a place where migration files live, and a database that matches them from the very first step.
**When to use it:** At the start of any project that manages its schema with migrations.

**Analogy:** Setting up a **new notebook** before taking notes. Page one is blank, and every change goes in as a dated entry.

### Step 1: a new database
```sql
CREATE DATABASE migration_demo;
```
**Output:**
```
CREATE DATABASE
```

### Step 2: a new project
```bash
mkdir migration-demo
cd migration-demo
npm init -y
npm install node-pg-migrate pg
```
**Output (shape):**
```
Wrote to ...\migration-demo\package.json
added 20 packages
```
`pg` is the PostgreSQL driver that node-pg-migrate uses.

### Step 3: a `migrate` script
Edit `package.json` and add one line to `scripts`:
```json
{
  "scripts": {
    "migrate": "node-pg-migrate"
  }
}
```
Now `npm run migrate <command>` runs the tool.

### Step 4: tell it which database
It reads the **`DATABASE_URL`** environment variable:
```
postgres://USER:PASSWORD@HOST:PORT/DATABASE
```
| System | Set it for the current terminal |
|---|---|
| macOS, Linux (bash, zsh) | `export DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/migration_demo` |
| Windows PowerShell | `$env:DATABASE_URL="postgres://postgres:YOURPASSWORD@localhost:5432/migration_demo"` |
| Windows Command Prompt | `set DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/migration_demo` |

### Better: a `.env` file
If the `dotenv` package is installed, node-pg-migrate loads a `.env` file automatically:
```bash
npm install dotenv
```
Create `.env`:
```
DATABASE_URL=postgres://postgres:YOURPASSWORD@localhost:5432/migration_demo
```
**Then keep it out of Git** by creating `.gitignore` with:
```
node_modules
.env
```

### Step 5: check the connection
```bash
psql "postgres://postgres:YOURPASSWORD@localhost:5432/migration_demo" -c "SELECT current_database();"
```
**Output:**
```
 current_database
------------------
 migration_demo
(1 row)
```
If a password has special characters (`@`, `/`, `#`), URL-encode them (`@` becomes `%40`).

### The project now looks like
```
migration-demo/
├── node_modules/
├── .env
├── .gitignore
├── package.json
└── (migrations/ appears in topic 190)
```

> ⚠️ **Warning:** **Never commit `.env`.** It holds your database password.

> ⚠️ **Warning:** Point `DATABASE_URL` at the **right** database every time. Check with `SELECT current_database();` before running a migration.

> 🏆 **Golden Rule:** **A migration project is a folder, a tool, and one connection string.** Get the connection right first.





## ✍️ 190. Generating and Writing Migrations

**What it does:** Creates a **migration file** with the tool, then fills in its **`up`** (apply) and **`down`** (undo) parts.
**Why it is used:** The tool names and numbers the file for you, so the order is always right.
**When to use it:** Every time the schema needs to change.

**Analogy:** A **dated page** in a lab notebook: what you did, and how to reverse it.

### Generate the file
```bash
npm run migrate create add-users-table
```
**Output (the path and timestamp will differ):**
```
Created migration -- C:\Users\you\migration-demo\migrations\1796860800000_add-users-table.js
```
| Part of the name | Meaning |
|---|---|
| `migrations/` | The default folder, created for you |
| `1796860800000` | A **timestamp**, which sets the order |
| `add-users-table` | Your description (spaces and underscores become dashes) |

### What the empty file looks like
```js
exports.up = (pgm) => {};

exports.down = (pgm) => {};
```
`pgm` is a helper object. Its functions only **collect** SQL, and the tool runs it later, in a transaction.

### Write it with plain SQL
```js
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      username VARCHAR(30) NOT NULL UNIQUE,
      email VARCHAR(255)
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql(`DROP TABLE users;`);
};
```
Writing raw SQL means everything you learned in this course (constraints, checks, indexes) goes straight in.

### Or use the helper functions
```js
exports.up = (pgm) => {
  pgm.createTable("users", {
    id: "id",
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    username: { type: "varchar(30)", notNull: true, unique: true },
    email: { type: "varchar(255)" },
  });
};
```
With helpers like `createTable`, the tool can often **work out the `down` for you** by reversing the steps. With raw `pgm.sql`, you must write `down` yourself.

### Helpers or raw SQL?
| | `pgm.sql(...)` | `pgm.createTable(...)` and friends |
|---|---|---|
| **You write** | SQL you already know | JavaScript objects |
| **Can use** | Every PostgreSQL feature (`CHECK`, partial indexes) | The options the helper supports |
| **Auto `down`** | ❌ Write it yourself | ✅ Often inferred |
| **Best for** | Reviewing the SQL exactly | Quick, simple changes |

### Other file types
`npm run migrate create name -- -j sql` (or `--migration-file-language sql`) creates a plain **SQL** file instead of JavaScript. Flags go after `--` so npm passes them to the tool.

### Writing rules
| Rule | Why |
|---|---|
| **One change per file** | Easy to review and undo |
| **Always write `down`** | An empty `down` means you can't go back |
| `down` reverses `up` **in the opposite order** | Drop the child before the parent |
| **Don't edit it after it has run** | Add a new migration instead (topic 186) |

> ⚠️ **Warning:** Check the generated file's **style** before pasting code. Newer versions of the tool may generate ES module syntax (`export const up = ...`) instead of `exports.up`.

> ⚠️ **Warning:** `down` that drops a table **deletes its data**. Back up first (topic 136).

> 🏆 **Golden Rule:** **Generate the file, write `up`, then write `down` straight away.** Both halves belong in the same commit.






## ▶️ 191. Applying and Reverting Migrations

**What it does:** Runs migrations with **`up`**, undoes them with **`down`**, and shows how the tool **tracks** what has run.
**Why it is used:** This is the daily workflow, and the safety net when a change was wrong.
**When to use it:** After writing a migration, and before every deploy.

**Analogy:** A **play and rewind** button on the schema.

### The commands
| Command | Does |
|---|---|
| `npm run migrate up` | Runs **all** pending migrations |
| `npm run migrate up 1` | Runs the **next one** only |
| `npm run migrate down` | Undoes the **last** migration |
| `npm run migrate down 2` | Undoes the last **two** |
| `npm run migrate redo` | `down` once, then `up` once |

### Apply
```bash
npm run migrate up
```
**Output (the shape; names and timestamps will differ):**
```
> Migrating files:
> - 1796860800000_add-users-table
### MIGRATION 1796860800000_add-users-table (UP) ###
CREATE TABLE users ( ... );
INSERT INTO "public"."pgmigrations" (name, run_on) VALUES ('1796860800000_add-users-table', NOW());

Migrations complete!
```
Notice the last `INSERT`: the tool **records** the migration in its own table.

### Check the database
```sql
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
```sql
SELECT id, name, run_on FROM pgmigrations ORDER BY id;
```
**Output:**
```
 id |             name              |            run_on
----+-------------------------------+-------------------------------
  1 | 1796860800000_add-users-table | 2026-12-10 10:30:00.123456
(1 row)
```
`pgmigrations` is the tool's default tracking table (the name can be changed in its settings).

### Run `up` again
```bash
npm run migrate up
```
**Output (the shape):**
```
No migrations to run!
Migrations complete!
```
It **does nothing**, because the file is already recorded as applied. That makes the command safe to run again and again.

### Revert
```bash
npm run migrate down
```
**Output (the shape):**
```
### MIGRATION 1796860800000_add-users-table (DOWN) ###
DROP TABLE users;
DELETE FROM "public"."pgmigrations" WHERE name = '1796860800000_add-users-table';

Migrations complete!
```
The table is gone, and the tracking row is removed. Run `up` once more to bring it back, so later topics have it:
```bash
npm run migrate up
```

### What happens when a migration fails
Each migration runs **inside a transaction** (topics 180 to 184). A failing statement **rolls everything back**, and nothing is recorded:
```
Error: relation "users" already exists
```
Fix the file, then run `up` again.

### Safe habits
| Habit | Why |
|---|---|
| Run `up` on a **development** database first | Find mistakes cheaply |
| `down` then `up` (or `redo`) to test your `down` | An untested `down` is a guess |
| Use `up 1` to go **one step at a time** while learning | Easier to inspect |
| In production, run `up` only, and never `down` casually | `down` can delete real data |

> ⚠️ **Warning:** A migration can be **locked** if a previous run was killed halfway. The tool uses an advisory lock to stop two runs at once, so check its docs for the unlock command if you hit this.

> ⚠️ **Warning:** `down` in production deletes data. A backup is the real undo (topic 136).

> 🏆 **Golden Rule:** **`up` applies pending migrations, `down` reverses the last one, and the tracking table remembers.** Test both directions.





## 2️⃣ 192. Generating and Applying a Second Migration

**What it does:** Adds a **second** migration (a `posts` table linked to `users`) and shows that the tool runs **only the new one**, building on the first.
**Why it is used:** This is what migrations are for: **small steps, stacked in order**, instead of one giant schema file.
**When to use it:** Every time the schema grows.

**Analogy:** Adding **page two** to the notebook. Page one stays exactly as written.

### Generate it
```bash
npm run migrate create add-posts-table
```
**Output (shape):**
```
Created migration -- C:\Users\you\migration-demo\migrations\1796860900000_add-posts-table.js
```
Its timestamp is **later** than the first, so it sorts after it.

### Write it
```js
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE posts (
      id SERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      url VARCHAR(200) NOT NULL,
      caption VARCHAR(240),
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX posts_user_id_idx ON posts (user_id);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`DROP TABLE posts;`);
};
```
It uses what you've learned: a foreign key, `ON DELETE CASCADE`, and an index on the foreign key (topic 152). It depends on `users`, which the **first** migration created.

### Apply it: only the new one runs
```bash
npm run migrate up
```
**Output (shape):**
```
> Migrating files:
> - 1796860900000_add-posts-table
### MIGRATION 1796860900000_add-posts-table (UP) ###
CREATE TABLE posts ( ... );
...
Migrations complete!
```
The first migration isn't listed, because it was already applied.
```sql
SELECT name FROM pgmigrations ORDER BY id;
```
**Output:**
```
             name
-------------------------------
 1796860800000_add-users-table
 1796860900000_add-posts-table
(2 rows)
```

### Use the new tables
```sql
INSERT INTO users (username) VALUES ('monahan93');
INSERT INTO posts (url, user_id) VALUES ('http://one.jpg', 1);

SELECT p.url, u.username FROM posts AS p JOIN users AS u ON u.id = p.user_id;
```
**Output:**
```
INSERT 0 1
INSERT 0 1
      url       | username
----------------+-----------
 http://one.jpg | monahan93
(1 row)
```

### Reverting goes **backwards**, one at a time
```bash
npm run migrate down
```
This removes **only `posts`** (the last migration). The next `down` would remove `users`. Reapply with `npm run migrate up`.

### A change to an existing table: a third migration
To add a column, create a **new** file instead of editing the old one:
```js
exports.up = (pgm) => {
  pgm.sql(`ALTER TABLE users ADD COLUMN bio VARCHAR(400);`);
};

exports.down = (pgm) => {
  pgm.sql(`ALTER TABLE users DROP COLUMN bio;`);
};
```

### Order matters
| Situation | Result |
|---|---|
| Migration 2 refers to a table from migration 1 | ✅ Works, because 1 runs first |
| Two teammates create migrations at the same time | Both files have different timestamps, and the tool runs them in timestamp order. Review them together |
| A **new** migration has an **earlier** timestamp than one already run | The tool may refuse, because of its order check |

### Commit the files
```bash
git add migrations package.json
git commit -m "feat(db): add users and posts migrations"
```

### Clean up when you're done
```sql
DROP DATABASE migration_demo;
```
Run it from a **different** database (such as `postgres`), because you can't drop the one you're connected to (topic 136).

> ⚠️ **Warning:** **Never edit `1796860800000_add-users-table.js` after it has run.** Other databases would keep the old version. Write a new migration.

> ⚠️ **Warning:** `DROP TABLE posts` in `down` deletes every post. Use it only on practice or development data.

> 🏆 **Golden Rule:** **Each change is a new, small migration.** The tool runs the pending ones, in order, once each.