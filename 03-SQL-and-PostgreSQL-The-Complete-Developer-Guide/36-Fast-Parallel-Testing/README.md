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