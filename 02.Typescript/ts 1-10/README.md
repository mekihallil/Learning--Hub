## 🔷 1. TypeScript Introduction

### What is TypeScript?
TypeScript (TS) is **JavaScript plus types**. You write `.ts` files, the compiler **checks the types**, then produces plain JavaScript.
```ts
let age: number = 30;
age = "thirty"; // Error: Type 'string' is not assignable to type 'number'.
```
Every valid JavaScript file is also valid TypeScript. Types **disappear** when compiled.

> Analogy: **spell-check for code**. It underlines mistakes before you ship.

### TypeScript vs JavaScript
| | JavaScript | TypeScript |
|---|---|---|
| Typing | Dynamic (checked while running) | **Static** (checked before running) |
| Errors found | At run time, by users | At **compile time**, by you |
| Runs in browser or Node | ✅ Directly | After compiling (or type stripping) |
| Editor help | Basic | **Autocomplete, rename, jump to definition** |
| Extra step | None | A compile or check step |

### Why TypeScript?
```js
// JavaScript: no error, wrong answer
function total(price, qty) { return price * qty; }
total("10", "x"); // NaN
```
```ts
// TypeScript: caught immediately
function total(price: number, qty: number) { return price * qty; }
total("10", 2); // Error: Argument of type 'string' is not assignable to parameter of type 'number'.
```

### Advantages of TypeScript
| Advantage | Meaning |
|---|---|
| **Fewer bugs** | Type mistakes are found before the code runs |
| **Better editor support** | Autocomplete, inline docs, safe renaming |
| **Self-documenting** | A signature tells you what a function expects |
| **Safer refactoring** | Change a type and the compiler lists every break |
| **Scales to teams** | Large codebases stay understandable |

### Installing TypeScript
```bash
node --version
npm init -y
npm install --save-dev typescript
npx tsc --version
```
**Output:**
```
Version x.y.z
```
A **local** install (per project) beats a global one, because every teammate uses the same version.

### TypeScript Compiler (`tsc`)
| Command | Does |
|---|---|
| `npx tsc --init` | Creates a starter `tsconfig.json` |
| `npx tsc` | Compiles the project using `tsconfig.json` |
| `npx tsc hello.ts` | Compiles one file |
| `npx tsc --watch` | Recompiles when files change |
| `npx tsc --noEmit` | **Only checks types**, writes no files |

> ⚠️ When you name files on the command line (`tsc hello.ts`), `tsconfig.json` is **ignored**.

### Compiling TypeScript into JavaScript
`hello.ts`:
```ts
function greet(name: string): string {
  return `Hello, ${name}!`;
}
console.log(greet("TypeScript"));
```
```bash
npx tsc hello.ts
node hello.js
```
**`hello.js` (types erased; exact output depends on `target`):**
```js
function greet(name) {
    return `Hello, ${name}!`;
}
console.log(greet("TypeScript"));
```
**Output:**
```
Hello, TypeScript!
```
> ⚠️ By default `tsc` **still writes the `.js` file even when there are type errors**. Set `"noEmitOnError": true` to stop that.

### TypeScript Development Environment
| Tool | Job |
|---|---|
| **Node.js (LTS)** | Runs the code |
| **VS Code** | Best built-in TypeScript support |
| **`tsconfig.json`** | Compiler settings |
| **A runner** (`tsx`, `ts-node`) | Runs `.ts` files directly in development |
| **ESLint and Prettier** | Style and lint checks |

**A minimal `tsconfig.json`:**
```json
{
  "compilerOptions": {
    "target": "es2022",
    "module": "nodenext",
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```
**Typical `package.json` scripts:**
```json
"scripts": {
  "build": "tsc",
  "typecheck": "tsc --noEmit",
  "dev": "tsx watch src/index.ts"
}
```
(`npm install --save-dev tsx` for the `dev` script.)

**Running `.ts` files directly in Node:** from **Node 22.18** the command `node file.ts` works with **no flag**. Node only **strips the types** and **does not type check**, so run `npx tsc --noEmit` separately. It supports only syntax that disappears cleanly, so `enum` and class parameter properties (topics 6 and 9) need a runner like `tsx`. Setting `"erasableSyntaxOnly": true` makes `tsc` warn you about such syntax.

> ⚠️ **Warning:** Running code is **not** the same as checking it. Always keep a `tsc --noEmit` step in your workflow and in CI.

> 🏆 **Golden Rule:** **TypeScript checks the code, then JavaScript runs it.** Types exist only while you write.






## 🔤 2. Primitive Types

### String
```ts
let name: string = "Sam";
let greeting: string = `Hi, ${name}`;
```
Use lowercase `string`, never `String` (that's the wrapper object).

### Number
```ts
let price: number = 19.99;
let hex: number = 0xff;
let big: number = Infinity; // NaN and Infinity are numbers too
```
There's **one** `number` type for integers and decimals.

### Boolean
```ts
let done: boolean = false;
```

### Null
```ts
let value: string | null = null;
value = "hello";
let bad: string = null; // Error: Type 'null' is not assignable to type 'string'.
```
That error appears with `strictNullChecks` (included in `strict`).

### Undefined
```ts
let x: number | undefined;     // starts as undefined
function find(id: number): string | undefined { return undefined; }
const len = find(1)?.length;   // optional chaining
const safe = find(1) ?? "none"; // nullish default
```

### BigInt
```ts
const big: bigint = 9007199254740993n;
```
Needs `target` ES2020 or newer. Don't mix with `number`: `big + 1` is an error, use `big + 1n`.

### Symbol
```ts
const id: symbol = Symbol("id");
const key: unique symbol = Symbol("key"); // only on const declarations
```
Every `Symbol()` is unique, which makes it handy for hidden property keys.

### Any
```ts
let x: any = 1;
x.foo.bar();   // No compile error, crashes at run time
```
`any` **turns type checking off**. Avoid it.

### Unknown
```ts
let v: unknown = "hi";
v.toUpperCase();                      // Error: 'v' is of type 'unknown'.
if (typeof v === "string") v.toUpperCase(); // OK after narrowing
```
`unknown` is the **safe** `any`: you can hold anything, but must **check before using**.

### Never
```ts
function fail(msg: string): never { throw new Error(msg); }

type Shape = "circle" | "square";
function area(s: Shape) {
  switch (s) {
    case "circle": return 1;
    case "square": return 2;
    default: { const check: never = s; return check; } // errors if a case is missed
  }
}
```
`never` means "can't happen": a function that never returns, or an impossible value.

### Void
```ts
function log(msg: string): void { console.log(msg); }
```
`void` means "returns nothing useful."

### Comparing the odd ones
| Type | Holds | Using it | Typical use |
|---|---|---|---|
| `any` | Anything | **No checks** | Avoid |
| `unknown` | Anything | Must narrow first | Untrusted input (JSON, API data) |
| `never` | **Nothing** | Can't have a value | Impossible branches, `throw` |
| `void` | `undefined` | Function with no result | Callbacks, `console.log` wrappers |

> ⚠️ **Warning:** `any` spreads. One `any` can make everything it touches unchecked. Prefer `unknown`.

> ⚠️ **Warning:** `typeof null` is `"object"` in JavaScript. Check `value === null` explicitly.

> 🏆 **Golden Rule:** **Use `unknown` instead of `any`, and `never` to prove you handled every case.**