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