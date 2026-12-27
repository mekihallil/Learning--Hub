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






## 🧠 3. Type System

### Static vs Dynamic Typing
| | Dynamic (JavaScript) | Static (TypeScript) |
|---|---|---|
| Types checked | **While running** | **Before running** |
| A variable's type can change | ✅ | ❌ (unless you allow it) |
| Errors caught | Late | Early |

Types exist **only at compile time**. They're erased from the JavaScript.

### Type Annotations
```ts
let age: number = 30;
function double(n: number): number { return n * 2; }
```
`: type` after a name tells TS what it must be.

### Type Inference
TS works out types for you:
```ts
let city = "Addis";   // inferred: string
const count = 3;      // inferred: 3 (the literal)
function add(a: number, b: number) { return a + b; } // return type inferred: number
```
**Rule of thumb:** annotate function **parameters**, let TS infer the rest.

### Type Checking
```ts
let n: number = 5;
n.toUpperCase(); // Error: Property 'toUpperCase' does not exist on type 'number'.
```
Run `npx tsc --noEmit` to check a whole project.

### Type Compatibility
TS uses **structural typing**: shape matters, not names.
```ts
type Named = { name: string };
const user = { name: "Sam", age: 30 };
const n: Named = user; // OK: it has everything Named needs
```

### Type Widening
```ts
let a = "hi";          // string   (widened, because let can change)
const b = "hi";        // "hi"     (stays literal)
const c = { dir: "left" };            // { dir: string }
const d = { dir: "left" } as const;   // { readonly dir: "left" }

function move(dir: "left" | "right") {}
move(c.dir); // Error: Argument of type 'string' is not assignable to parameter of type '"left" | "right"'.
move(d.dir); // OK
```

### Type Narrowing
TS refines a type inside a check:
```ts
function show(x: string | number) {
  if (typeof x === "string") return x.toUpperCase(); // string here
  return x.toFixed(2);                                // number here
}
```
| Check | Narrows by |
|---|---|
| `typeof x === "string"` | Primitive type |
| `x instanceof Date` | Class |
| `"swim" in animal` | Property exists |
| `x === null` or `if (x)` | Null, undefined, truthiness |
| `r.ok` (a shared literal field) | **Discriminated union** |

**Custom type guard:**
```ts
function isString(x: unknown): x is string { return typeof x === "string"; }
```

### Union Types
```ts
let id: string | number;
id = "abc"; id = 42;
id.toFixed(2); // Error: Property 'toFixed' does not exist on type 'string | number'.
```
A union means **one of**. Only members common to every option are available until you narrow.

### Intersection Types
```ts
type Named = { name: string };
type Aged = { age: number };
type Person = Named & Aged;   // must have both
const p: Person = { name: "Sam", age: 30 };
```

### Literal Types
```ts
type Direction = "left" | "right";
function go(d: Direction) {}
go("up"); // Error: Argument of type '"up"' is not assignable to parameter of type 'Direction'.
```
Also numbers (`1 | 2 | 3`) and booleans (`true`).

### Type Aliases
```ts
type ID = string | number;
type Point = { x: number; y: number };
```
A name for any type, useful for unions and repeated shapes.

### Type Assertions
```ts
const el = document.getElementById("app") as HTMLDivElement;
const len = maybeName!.length;              // ! = "trust me, not null"
const x = "5" as number;                    // Error: Conversion of type 'string' to type 'number' may be a mistake...
```
An assertion tells the compiler "I know better." It does **nothing at run time**. TS only allows it when the types overlap.

### Type Casting
In TypeScript, "casting" really means **assertion**: no conversion happens. To change the **actual value**, convert it:
| Goal | Write |
|---|---|
| Text to number | `Number("5")` or `parseInt("5", 10)` |
| Number to text | `String(5)` or `(5).toString()` |
| Anything to boolean | `Boolean(x)` or `!!x` |
```ts
const wrong = "5" as unknown as number; // lies to the compiler, still a string at run time
const right = Number("5");              // really a number
```

### Subtypes and Supertypes
```ts
let lit: "a" = "a";
let s: string = lit;     // OK: "a" is a subtype of string
let back: "a" = s;       // Error: Type 'string' is not assignable to type '"a"'.
```
```
unknown          (top: everything fits in it)
  └─ string, number, boolean, object
       └─ "a", 1, true   (literals)
            └─ never     (bottom: fits in everything)
```
A **subtype can go anywhere its supertype is expected**, never the other way. (`any` sits outside the hierarchy and breaks the rules.)

> ⚠️ **Warning:** Assertions silence the compiler, **not** the bug. If you're wrong, it crashes at run time.

> ⚠️ **Warning:** `let` widens literals. Use `const` or `as const` when you need the exact value.

> 🏆 **Golden Rule:** **Let inference do the easy work, narrow unions with checks, and use assertions only when you truly know more than the compiler.**






## 🧱 4. Objects in TypeScript

### Object Types
```ts
let user: { name: string; age: number } = { name: "Sam", age: 30 };
```
An object type lists the **property names and their types**.

### Object Type Annotations
```ts
function greet(user: { name: string; age: number }): string {
  return `Hi ${user.name}`;
}
greet({ name: "Sam", age: 30 });
greet({ name: "Sam" }); // Error: Argument of type '{ name: string; }' is not assignable to parameter of type '{ name: string; age: number; }'.
```

### Optional Properties
```ts
type User = { name: string; email?: string };
const u: User = { name: "Sam" };
u.email?.toLowerCase();   // email is string | undefined
```

### Readonly Properties
```ts
type Config = { readonly id: number; name: string };
const c: Config = { id: 1, name: "a" };
c.id = 2; // Error: Cannot assign to 'id' because it is a read-only property.
```
`readonly` is checked **only at compile time**.

### Nested Objects
```ts
type Order = {
  id: number;
  customer: { name: string; address: { city: string; zip?: string } };
};
const o: Order = { id: 1, customer: { name: "Sam", address: { city: "Addis" } } };
const zip = o.customer.address.zip ?? "n/a";
```

### Index Signatures
For objects with **unknown key names**:
```ts
const scores: { [name: string]: number } = { sam: 90 };
scores.priya = 85;
const s = scores.nobody; // typed number, but really undefined at run time
```
Shorter: `Record<string, number>`. Turn on `noUncheckedIndexedAccess` to make `scores.nobody` type `number | undefined`.

### Type Aliases with Objects
```ts
type User = { id: number; name: string };
type Admin = User & { permissions: string[] };
```

### Interfaces with Objects
```ts
interface User { id: number; name: string; }
interface Admin extends User { permissions: string[]; }
```
| | `interface` | `type` |
|---|---|---|
| Describe an object | ✅ | ✅ |
| Extend | `extends` | `&` |
| **Merge** declarations with the same name | ✅ | ❌ |
| Unions, tuples, primitives | ❌ | ✅ |

**Rule of thumb:** use `interface` for object shapes that others extend, and `type` for everything else. Pick one style and stay consistent.

### Excess Property Checking
```ts
type User = { name: string };
const a: User = { name: "Sam", age: 30 };
// Error: Object literal may only specify known properties, and 'age' does not exist in type 'User'.

const data = { name: "Sam", age: 30 };
const b: User = data; // OK: not a fresh literal
```
Only **fresh object literals** are checked for extras, which catches typos like `nmae`.

### Object Type Compatibility
```ts
type User = { name: string; email: string };
const x: User = { name: "Sam" };
// Error: Property 'email' is missing in type '{ name: string; }' but required in type 'User'.

const full = { name: "Sam", email: "s@x.com", age: 30 };
const y: User = full; // OK: extra properties are fine for a variable
```
An object is assignable when it has **at least** every required property, with matching types.

> ⚠️ **Warning:** `{}` and `object` don't mean "an empty object." `{}` accepts almost any non-null value. Use `Record<string, never>` for a truly empty object.

> ⚠️ **Warning:** `readonly` doesn't freeze the value. Use `Object.freeze` for run-time protection.

> 🏆 **Golden Rule:** **Describe the shape once (alias or interface), mark optional with `?`, and let excess-property checks catch your typos.**







## 📚 5. Arrays and Tuples

### Array Type Annotations
```ts
let nums: number[] = [1, 2, 3];
let names: Array<string> = ["a", "b"];   // same thing
nums.push("4"); // Error: Argument of type 'string' is not assignable to parameter of type 'number'.
```
`number[]` is the usual style.

### Typed Arrays
Every element must match the array's type, and TS infers it:
```ts
const mixed = [1, "a"];          // (string | number)[]
const empty: string[] = [];      // annotate empty arrays, or they become any[]
```
JavaScript's **binary** typed arrays (`Uint8Array`, `Float64Array`) are also typed:
```ts
const bytes: Uint8Array = new Uint8Array([255, 1, 0]);
```

### Array of Objects
```ts
type User = { id: number; name: string };
const users: User[] = [{ id: 1, name: "Sam" }, { id: 2, name: "Priya" }];

const names = users.map((u) => u.name);         // string[]
const sam = users.find((u) => u.name === "Sam"); // User | undefined
sam.id; // Error: 'sam' is possibly 'undefined'.
```

### Readonly Arrays
```ts
const days: readonly string[] = ["Mon", "Tue"];
days.push("Wed"); // Error: Property 'push' does not exist on type 'readonly string[]'.
const copy = [...days, "Wed"];  // make a new array instead
```
Also written `ReadonlyArray<string>`.

### Multidimensional Arrays
```ts
const grid: number[][] = [[1, 2], [3, 4]];
grid[1][0]; // 3
```

### Tuples
A **fixed-length** array where each position has its own type:
```ts
let pair: [string, number] = ["age", 30];
const [label, value] = pair;
pair = [30, "age"]; // Error: Type 'number' is not assignable to type 'string'.
pair[2];            // Error: Tuple type '[string, number]' of length '2' has no element at index '2'.
```
Common use: returning **two values** from a function.

### Optional Tuple Elements
```ts
let point: [number, number, number?] = [1, 2];   // z is optional
```
Optional elements must come **last**.

### Readonly Tuples
```ts
const origin: readonly [number, number] = [0, 0];
origin[0] = 1; // Error: Cannot assign to '0' because it is a read-only property.
const pair = [1, "a"] as const;   // readonly [1, "a"]
```

### Named Tuples
```ts
type Range = [start: number, end: number];
function between(...r: Range) {}
```
Labels are **documentation** for editors only, and they don't change behavior.

### Tuple vs Array
| | Array | Tuple |
|---|---|---|
| Length | **Any** | **Fixed** |
| Element types | **All the same** | **Per position** |
| Typical use | A list of similar items | A small, ordered record (`[x, y]`, `[value, setValue]`) |
| Example | `string[]` | `[string, number]` |

> ⚠️ **Warning:** `push` is **allowed** on a tuple. `pair.push(5)` compiles, even though the length "should be" 2. Use `readonly` tuples to prevent it.

> ⚠️ **Warning:** `arr[10]` is typed as the element type, not `T | undefined`. Enable `noUncheckedIndexedAccess` to catch it.

> 🏆 **Golden Rule:** **Arrays for lists of the same thing, tuples for small fixed groups of different things.** Add `readonly` whenever the data shouldn't change.





## 🔢 6. Enums

An **enum** is a named set of constants.

### Numeric Enums
```ts
enum Direction { Up, Down, Left, Right }   // 0, 1, 2, 3
enum Status { Active = 1, Inactive, Banned } // 1, 2, 3 (counts up from the last value)

let d: Direction = Direction.Left;          // 2
let s: Direction = 5;                        // Error: Type '5' is not assignable to type 'Direction'.
```
Without a value, a member is the previous one plus 1. Since TypeScript 5.0, an out-of-range **literal** is an error.

### String Enums
```ts
enum Role { Admin = "ADMIN", User = "USER" }
const r: Role = Role.Admin;           // "ADMIN"
const bad: Role = "ADMIN";            // Error: Type '"ADMIN"' is not assignable to type 'Role'.
```
Every member needs a value, and the output is readable in logs and databases.

### Heterogeneous Enums
```ts
enum Mixed { No = 0, Yes = "YES" }
```
Mixes numbers and strings. It works, but there's rarely a good reason to.

### Computed Enums
```ts
enum File { Read = 1 << 0, Write = 1 << 1, Size = "abc".length }
enum Broken { A = "x".length, B }   // Error: Enum member must have initializer.
```
Values calculated at run time are allowed in numeric enums, but the member **after** one needs its own value.

### Constant Enums
```ts
const enum Color { Red, Green }
let c = Color.Red;     // compiled to: let c = 0 /* Color.Red */;
```
`const enum` leaves **no object** in the JavaScript, so it's smaller. The cost: you can't loop over it, `Color[0]` is an error, and bundlers using `isolatedModules` handle it badly.

### Enum Members
```ts
enum Direction { Up, Down }
type OnlyUp = Direction.Up;                 // each member is also a type
const names = Object.keys(Direction);       // numeric enums include reverse keys
type Keys = keyof typeof Direction;         // "Up" | "Down"
```

### Reverse Mapping
```ts
enum Direction { Up, Down }
Direction[0];       // "Up"
Direction.Up;       // 0
```
**Numeric enums only.** String enums don't get it. This is the JavaScript TypeScript generates:
```js
var Direction;
(function (Direction) {
    Direction[Direction["Up"] = 0] = "Up";
    Direction[Direction["Down"] = 1] = "Down";
})(Direction || (Direction = {}));
```

### Enums vs Objects
```ts
const Direction = { Up: "UP", Down: "DOWN" } as const;
type Direction = (typeof Direction)[keyof typeof Direction];   // "UP" | "DOWN"
```
| | `enum` | `as const` object |
|---|---|---|
| Real JavaScript code generated | ✅ | ✅ (just an object) |
| Works with Node's type stripping and `erasableSyntaxOnly` | ❌ | ✅ |
| Reverse mapping | Numeric only | ❌ |
| Can't accidentally accept a plain string | ✅ (string enums) | ❌ |

### Enums as Union Types
```ts
type Status = "active" | "inactive";    // no runtime code at all
function set(s: Status) {}
set("active");
```
Union enum members behave like unions too (`Direction.Up | Direction.Down`).

**Which to pick?** String literal unions for most things, an `as const` object when you also need the values at run time, and `enum` when your codebase already uses them.

> ⚠️ **Warning:** Numeric enums print as numbers in logs and JSON. Prefer string members.

> ⚠️ **Warning:** `enum` is **not** erasable. Node's type stripping rejects it. Use `tsx`, `tsc`, or switch to a union.

> 🏆 **Golden Rule:** **Default to string literal unions.** Reach for an enum only when you need a run-time object with named members.






## ⚙️ 7. Functions

### Function Declarations
```ts
function add(a: number, b: number): number {
  return a + b;
}
```
Hoisted, so you can call it before the line where it's written.

### Function Expressions
```ts
const add = function (a: number, b: number): number {
  return a + b;
};
```

### Arrow Functions
```ts
const add = (a: number, b: number): number => a + b;
const log = (msg: string) => console.log(msg);
```
Arrow functions keep the surrounding `this` (topic 9).

### Function Type Annotations
```ts
let op: (a: number, b: number) => number;
op = (x, y) => x * y;               // x and y are inferred as numbers

type BinaryOp = (a: number, b: number) => number;
const sub: BinaryOp = (a, b) => a - b;
```

### Parameter Types
```ts
function greet(name: string, age: number) {}
greet("Sam");        // Error: Expected 2 arguments, but got 1.
greet("Sam", "30");  // Error: Argument of type 'string' is not assignable to parameter of type 'number'.
```
TypeScript checks the **count** and the **types**.

### Return Types
```ts
function half(n: number): number { return n / 2; }   // annotated
function double(n: number) { return n * 2; }          // inferred: number
function bad(): number { return "x"; }                // Error: Type 'string' is not assignable to type 'number'.
```
Annotate return types on exported functions. It documents them and catches accidental changes.

### Optional Parameters
```ts
function greet(name: string, title?: string) {
  return title ? `${title} ${name}` : name;       // title is string | undefined
}
function wrong(a?: number, b: number) {}          // Error: A required parameter cannot follow an optional parameter.
```

### Default Parameters
```ts
function power(base: number, exp = 2) { return base ** exp; }   // exp is a number
power(3);              // 9
power(3, undefined);   // 9: passing undefined uses the default
```

### Rest Parameters
```ts
function sum(...nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}
sum(1, 2, 3);
sum(...[4, 5]);
```

### Void Return Type
```ts
function log(msg: string): void { console.log(msg); }
type Callback = () => void;
const cb: Callback = () => 42;     // OK: a callback type with void may return anything
function strict(): void { return 42; }   // Error: Type 'number' is not assignable to type 'void'.
```

### Never Return Type
```ts
function fail(msg: string): never { throw new Error(msg); }
function loop(): never { while (true) {} }
```

### Function Overloading
```ts
function format(x: string): string;
function format(x: number): string;
function format(x: string | number): string {   // implementation: not visible to callers
  return typeof x === "string" ? x.trim() : x.toFixed(2);
}
format("  hi ");
format(3.14159);
format(true);     // Error: No overload matches this call.
```

### Function Call Signatures
```ts
type Counter = {
  (start: number): string;     // callable
  description: string;          // and has a property
};
```

### Anonymous Functions
```ts
const nums = [1, 2, 3];
const doubled = nums.map((n) => n * 2);   // n is inferred as number
```
The type is inferred from **context** (contextual typing), so you rarely annotate callbacks.

### Async Functions
```ts
async function load(id: number): Promise<string> {
  const res = await fetch(`/api/${id}`);
  return res.text();
}
async function wrong(): string {}   // Error: The return type of an async function or method must be the global Promise<T> type.
```

### Parameter Destructuring
```ts
function area({ w, h }: { w: number; h: number }) { return w * h; }

type Opts = { name: string; age?: number };
function show({ name, age = 18 }: Opts) { return `${name}, ${age}`; }
```

### Callback Functions
```ts
function fetchData(done: (error: Error | null, data?: string) => void) {
  done(null, "hello");
}
fetchData((err, data) => {
  if (err) return;
  console.log(data);
});
```

### Polymorphic Functions
One function that works for **many types** (generics, topic 8):
```ts
function first<T>(items: T[]): T | undefined { return items[0]; }
const a = first([1, 2, 3]);      // number | undefined
const b = first(["x", "y"]);     // string | undefined
```

> ⚠️ **Warning:** Overload **implementation** signatures aren't callable. Only the overload lines above them are.

> ⚠️ **Warning:** A `void` callback type accepts a function that returns something. The result is just ignored.

> 🏆 **Golden Rule:** **Annotate parameters, let TypeScript infer locals, and annotate return types on public functions.**






## 🧬 8. Generics

### Introduction to Generics
Generics let a function or type work with **many types without losing which one**.
```ts
function identityAny(v: any): any { return v; }
const a = identityAny("hi");     // any: the type is lost

function identity<T>(v: T): T { return v; }
const b = identity("hi");        // string
```
> Analogy: a **labelled box**. The box type is fixed, and the label (`T`) says what's inside.

### Generic Functions
```ts
function wrap<T>(value: T): T[] { return [value]; }
wrap(1);            // number[]  (inferred)
wrap<string>("a");  // string[]  (explicit)
```

### Generic Type Parameters
`T` is a **placeholder** filled in at the call. Common names: `T` (type), `U` (second), `K` (key), `V` (value), `E` (element).

### Multiple Type Parameters
```ts
function pair<A, B>(a: A, b: B): [A, B] { return [a, b]; }
const p = pair("age", 30);       // [string, number]

function map<T, U>(items: T[], fn: (x: T) => U): U[] { return items.map(fn); }
```

### Generic Constraints
```ts
function len<T extends { length: number }>(x: T): number { return x.length; }
len("abc");       // 3
len([1, 2]);      // 2
len(5);           // Error: Argument of type 'number' is not assignable to parameter of type '{ length: number; }'.
```
`extends` means "must at least have this shape."

### Generic Interfaces
```ts
interface Box<T> { value: T }
interface ApiResponse<T> { data: T; error?: string }

const r: ApiResponse<{ id: number }> = { data: { id: 1 } };
```

### Generic Classes
```ts
class Stack<T> {
  private items: T[] = [];
  push(item: T) { this.items.push(item); }
  pop(): T | undefined { return this.items.pop(); }
}
const s = new Stack<number>();
s.push(1);
s.push("a");   // Error: Argument of type 'string' is not assignable to parameter of type 'number'.
```

### Generic Type Aliases
```ts
type Maybe<T> = T | null;
type Pair<A, B> = [A, B];
type Callback<T> = (data: T) => void;
```

### Generic Default Values
```ts
interface Response<T = unknown> { data: T }
const r: Response = { data: 123 };        // T is unknown
const s: Response<string> = { data: "x" };
```

### Keyof Operator
```ts
type User = { id: number; name: string };
type UserKey = keyof User;                 // "id" | "name"

function getProp<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key]; }
const u: User = { id: 1, name: "Sam" };
getProp(u, "name");     // string
getProp(u, "email");    // Error: Argument of type '"email"' is not assignable to parameter of type '"id" | "name"'.
```

### Generic Arrays
```ts
function last<T>(arr: T[]): T | undefined { return arr[arr.length - 1]; }
function readOnly<T>(arr: readonly T[]): T | undefined { return arr[0]; }
const list: Array<string> = ["a"];   // same as string[]
```

### Generic Objects
```ts
const scores: Record<string, number> = { sam: 90 };

type Dict<T> = { [key: string]: T };
type Partial2<T> = { [K in keyof T]?: T[K] };   // how built-in Partial works
```
| Built-in | Meaning |
|---|---|
| `Partial<T>` | All properties optional |
| `Required<T>` | All required |
| `Readonly<T>` | All readonly |
| `Pick<T, K>` | Keep only keys `K` |
| `Omit<T, K>` | Remove keys `K` |
| `Record<K, V>` | Keys `K`, values `V` |

### Generic Constraints with Extends
```ts
function merge<T extends object, U extends object>(a: T, b: U): T & U { return { ...a, ...b }; }

function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((i) => i[key]);          // K is constrained by T
}
```
A constraint can **refer to another parameter**.

### Generics vs Function Overloading
```ts
// Overloads: fixed pairs of input and output
function toArray(x: string): string[];
function toArray(x: number): number[];
function toArray(x: any) { return [x]; }

// Generic: one signature covers everything
function toArray2<T>(x: T): T[] { return [x]; }
```
| | Generics | Overloads |
|---|---|---|
| Use when | The output type **depends on** the input type | A few **different argument shapes** with unrelated results |
| Scales to new types | ✅ Automatically | ❌ Add a signature each time |

> ⚠️ **Warning:** Don't add a type parameter used only once. `function f<T>(x: T): void` is just `function f(x: unknown)`.

> ⚠️ **Warning:** Generics are **erased** at run time. You can't write `new T()` or `typeof T`.

> 🏆 **Golden Rule:** **Use generics when a type should flow from input to output, and constrain them with `extends` so you can use what you need.**





## 🏛️ 9. Classes and Objects

### Introduction to Classes
A class is a **blueprint** for objects (data plus behavior). JavaScript has classes, and TypeScript adds **types and access modifiers**.

### Creating Classes
```ts
class User {
  name: string;
  constructor(name: string) { this.name = name; }
}
class Bad { name: string; }   // Error: Property 'name' has no initializer and is not definitely assigned in the constructor.
```
Each property must be given a value (strict mode).

### Objects and Instances
```ts
const sam = new User("Sam");
sam instanceof User;     // true
```
`new` builds an **instance**, an object made from the class.

### Constructors
```ts
class Point {
  constructor(public x = 0, public y = 0) {}
}
new Point();       // x: 0, y: 0
new Point(3, 4);
```
A class has **one** constructor, with optional and default parameters. (`public x` here is a parameter property, shown below.)

### Properties and Methods
```ts
class Counter {
  count = 0;                    // property with a default
  increment(): void { this.count++; }
  get isZero() { return this.count === 0; }
}
```

### The `this` Keyword
```ts
class Greeter {
  constructor(private name: string) {}
  greet() { return `Hi, ${this.name}`; }
  greetArrow = () => `Hi, ${this.name}`;      // bound to the instance
}
const g = new Greeter("Sam");
const f = g.greet;
f();             // run-time TypeError: Cannot read properties of undefined (reading 'name')
const h = g.greetArrow;
h();             // "Hi, Sam"
```
A method **loses `this`** when you detach it (callbacks, event handlers). Use an arrow property, or `.bind(g)`.

### Classes as Types
```ts
function show(u: User) { return u.name; }
show(new User("Sam"));
show({ name: "Priya" });   // OK: structural typing (topic 3)
```
A class name is both a **value** and a **type**.

### Access Modifiers
| Modifier | Reachable from |
|---|---|
| `public` (default) | Anywhere |
| `protected` | The class and its subclasses |
| `private` | The class only (checked at compile time) |
| `#name` | The class only, **enforced at run time** |

### Public Properties
```ts
class A { public id = 1; }     // "public" is optional
```

### Private Properties
```ts
class Account {
  private balance = 100;
  #pin = 1234;                    // real JavaScript privacy
}
const a = new Account();
a.balance;   // Error: Property 'balance' is private and only accessible within class 'Account'.
a.#pin;      // Error: Property '#pin' is not accessible outside class 'Account' because it has a private identifier.
```
`private` is erased in the JavaScript, so it's only a compile-time rule. `#` really hides the field.

### Protected Properties
```ts
class Base { protected secret = "x"; }
new Base().secret;   // Error: Property 'secret' is protected and only accessible within class 'Base' and its subclasses.
```

### Readonly Properties
```ts
class Order {
  readonly id: number;
  constructor(id: number) { this.id = id; }   // allowed here
  cancel() { this.id = 0; }                    // Error: Cannot assign to 'id' because it is a read-only property.
}
```

### Getters and Setters
```ts
class Temp {
  private _c = 0;
  get fahrenheit() { return this._c * 1.8 + 32; }
  set celsius(v: number) { this._c = v; }
}
const t = new Temp();
t.celsius = 100;
t.fahrenheit;          // 212
t.fahrenheit = 5;      // Error: Cannot assign to 'fahrenheit' because it is a read-only property.
```
A getter with no setter is **read-only**.

### Static Properties
```ts
class User {
  static count = 0;
  constructor() { User.count++; }
}
User.count;    // on the class
new User().count; // Error: Property 'count' does not exist on type 'User'. Did you mean to access the static member 'User.count' instead?
```

### Static Methods
```ts
class User {
  constructor(public name: string) {}
  static create(name: string) { return new User(name); }
}
const u = User.create("Sam");
```

### Static Blocks
```ts
class Config {
  static values: string[];
  static {
    Config.values = ["a", "b"];      // runs once, when the class is defined
  }
}
```

### Parameter Properties
```ts
class User {
  constructor(private name: string, public readonly id: number) {}
}
// Same as declaring both properties and assigning them in the constructor
```
> ⚠️ This is **not erasable** syntax. Node's type stripping and `erasableSyntaxOnly` reject it.

### Method Overriding
```ts
class Animal { speak() { return "..."; } }
class Dog extends Animal {
  override speak() { return "Woof"; }
}
```
`override` makes the compiler check the parent really has that method (more in topic 10).

### Class Expressions
```ts
const Point = class {
  constructor(public x: number, public y: number) {}
};
const p = new Point(1, 2);

const Named = class Inner { static kind = "named"; };   // Inner is only visible inside
```

> ⚠️ **Warning:** `private` stops **TypeScript code**, not JavaScript callers. Use `#` for real secrecy.

> ⚠️ **Warning:** Arrow-function properties create **one function per instance**. Use normal methods unless you need bound `this`.

> 🏆 **Golden Rule:** **Keep data private, expose small methods, and mark what never changes as `readonly`.**






## 🧬 10. Inheritance

### Introduction to Inheritance
A class can **reuse and extend** another class. It models an **"is a"** relationship (a Dog **is an** Animal).

### Parent and Child Classes
```ts
class Animal {
  constructor(public name: string) {}
  speak(): string { return `${this.name} makes a sound`; }
}
class Dog extends Animal {}          // child (subclass), with Animal as the parent (base class)
```

### The `extends` Keyword
```ts
const d = new Dog("Rex");
d.speak();             // "Rex makes a sound" (inherited)
d instanceof Animal;   // true
```
A class can extend **only one** class.

### The `super` Keyword
```ts
class Dog extends Animal {
  constructor(name: string, public breed: string) {
    super(name);                       // call the parent's constructor first
  }
  speak() { return super.speak() + " (woof)"; }   // call the parent's method
}
```
```ts
class Bad extends Animal {
  constructor(name: string) {
    this.name = name;   // Error: 'super' must be called before accessing 'this' in the constructor of a derived class.
    super(name);
  }
}
```

### Constructor Inheritance
```ts
class Cat extends Animal {}                     // no constructor: the parent's is used
new Cat("Tom");

class Bird extends Animal {
  constructor(name: string, public canFly: boolean) {}
  // Error: Constructors for derived classes must contain a 'super' call.
}
```

### Method Overriding
```ts
class Dog extends Animal {
  override speak() { return "Woof"; }
}
```
With `"noImplicitOverride": true`, forgetting the keyword is an error:
```
This member must have an 'override' modifier because it overrides a member in the base class 'Animal'.
```
An override must keep a **compatible signature**.

### Property Inheritance
```ts
class Dog extends Animal {
  bark() { return this.name; }       // name is inherited
}
new Dog("Rex").name;                 // "Rex"
```
Children inherit public and protected members. `private` ones aren't accessible.

### Protected Members
```ts
class Account {
  protected balance = 0;
}
class Savings extends Account {
  addInterest() { this.balance *= 1.05; }   // OK in a subclass
}
new Savings().balance;   // Error: Property 'balance' is protected and only accessible within class 'Account' and its subclasses.
```

### Abstract Classes
```ts
abstract class Shape {
  abstract area(): number;                   // no body: children must provide it
  describe() { return `Area: ${this.area()}`; }   // shared, concrete code
}
new Shape();   // Error: Cannot create an instance of an abstract class.
```
An abstract class is a **half-finished** parent you can't instantiate.

### Abstract Methods
```ts
class Square extends Shape {
  constructor(private side: number) { super(); }
  area() { return this.side ** 2; }
}
class Broken extends Shape {}
// Error: Non-abstract class 'Broken' does not implement inherited abstract member 'area' from class 'Shape'.
```

### Implementing Interfaces
```ts
interface Pet { name: string; play(): void }

class Puppy implements Pet {
  constructor(public name: string) {}
  play() { console.log("fetch!"); }
}
class Fish implements Pet {
  play() {}
}   // Error: Class 'Fish' incorrectly implements interface 'Pet'. Property 'name' is missing in type 'Fish' but required in type 'Pet'.
```
`implements` only **checks** the shape. It adds no code, and interfaces are erased.

### Multiple Interface Inheritance
```ts
interface Walker { walk(): void }
interface Swimmer { swim(): void }

class Duck implements Walker, Swimmer {          // one class, many interfaces
  walk() {}
  swim() {}
}
interface Amphibian extends Walker, Swimmer {}   // an interface can extend several
```

### Mixins
A pattern for adding abilities **without** multiple `extends`:
```ts
type Constructor<T = {}> = new (...args: any[]) => T;

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt = new Date();
  };
}

class User { constructor(public name: string) {} }
const TimestampedUser = Timestamped(User);
const u = new TimestampedUser("Sam");
u.name;        // "Sam"
u.createdAt;   // Date
```
Each mixin is a **function that takes a class and returns a bigger class**.

### Inheritance vs Composition
```ts
// Inheritance: "is a"
class Dog extends Animal {}

// Composition: "has a"
class Engine { start() {} }
class Car {
  constructor(private engine: Engine) {}
  drive() { this.engine.start(); }
}
```
| | Inheritance | Composition |
|---|---|---|
| Relationship | **is a** | **has a** |
| Coupling | Tight (child depends on parent) | Loose |
| Flexibility | Fixed at class definition | Swap parts at run time |
| Use when | A true "is a" with shared behavior | Reusing behavior without a family tree |

> ⚠️ **Warning:** Deep inheritance chains get fragile. A change in a parent can break every child.

> ⚠️ **Warning:** `implements` doesn't inherit any code. You must write every member yourself.

> 🏆 **Golden Rule:** **Prefer composition, and keep inheritance shallow.** Use abstract classes for a shared base, and interfaces for contracts.