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