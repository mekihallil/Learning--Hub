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