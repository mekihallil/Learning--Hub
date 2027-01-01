## 🧠 19. Advanced Types

### Type Narrowing
TypeScript follows your code's **control flow** and refines a type inside each branch.
```ts
function pad(x: string | string[] | null) {
  if (x === null) return "";                  // null removed
  if (Array.isArray(x)) return x.join(",");   // string[]
  return x.trim();                            // string
}
```
**Truthiness gotcha:**
```ts
function show(n: number | undefined) {
  if (n) return n.toFixed(2);   // 0 is falsy too, so 0 is treated as "missing"
}
```
Use `n !== undefined` when `0` or `""` are valid values.

### Type Guards
A **type guard** is any check that narrows a type.
| Guard | Narrows |
|---|---|
| `typeof x === "string"` | Primitives |
| `x instanceof Date` | Class instances |
| `"swim" in x` | Objects by property |
| `x.kind === "circle"` | Discriminated unions |
| `Array.isArray(x)` | Arrays |
| `x is T` (user-defined) | Anything you define |

### `typeof` Type Guards
`typeof` returns one of: `"string" "number" "bigint" "boolean" "symbol" "undefined" "object" "function"`.
```ts
function f(x: string | null | string[]) {
  if (typeof x === "object") {
    x;    // string[] | null   (typeof null is "object", a JavaScript quirk)
  }
}
```

### `instanceof` Type Guards
```ts
function year(d: Date | string) {
  return d instanceof Date ? d.getFullYear() : d.length;
}
interface Pet {}
const x: unknown = {};
x instanceof Pet;   // Error: 'Pet' only refers to a type, but is being used as a value here.
```
Works with **classes** (they exist at run time), not interfaces.

### `in` Operator
```ts
type Fish = { swim(): void };
type Bird = { fly(): void };
function move(a: Fish | Bird) {
  if ("swim" in a) a.swim();   // Fish
  else a.fly();                // Bird
}
function id(x: unknown) {
  if (typeof x === "object" && x !== null && "id" in x) x.id;   // unknown (TypeScript 4.9 and later)
}
```

### Discriminated Unions
Give every member a **literal tag** property, and checking it narrows the rest.
```ts
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number };

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.PI * s.radius ** 2;
    case "square": return s.side ** 2;
    default: return assertNever(s);
  }
}
function assertNever(x: never): never { throw new Error("Unexpected: " + JSON.stringify(x)); }
```
Add `{ kind: "triangle"; ... }` and the `default` line errors: `Argument of type '{ kind: "triangle"; ... }' is not assignable to parameter of type 'never'.` That's the **exhaustiveness check**.

### Type Predicates
```ts
function isString(x: unknown): x is string { return typeof x === "string"; }

const mixed: (string | number)[] = ["a", 1, "b"];
const strings = mixed.filter((x): x is string => typeof x === "string");   // string[]
```
TypeScript 5.5 and later can **infer** simple predicates, so `.filter((x) => x !== undefined)` also removes `undefined` from the type.
> ⚠️ A predicate is a **promise**. If your check is wrong, TypeScript believes you anyway.

### Assertion Functions
They **throw** if the check fails, so code after them is narrowed.
```ts
function assertIsString(v: unknown): asserts v is string {
  if (typeof v !== "string") throw new Error("Not a string");
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

function f(x: unknown) {
  assertIsString(x);
  x.toUpperCase();         // x is string from here on
}
```
The function must be **declared with an explicit type** (a function declaration, or a `const` with an annotation), otherwise: `Assertions require every name in the call target to be declared with an explicit type annotation.`

### Indexed Access Types
```ts
type User = { id: number; name: string; tags: string[] };
type Name = User["name"];               // string
type IdOrName = User["id" | "name"];    // number | string
type AnyValue = User[keyof User];       // number | string | string[]
type Tag = User["tags"][number];        // string
type Bad = User["email"];               // Error: Property 'email' does not exist on type 'User'.

const roles = ["admin", "user"] as const;
type Role = (typeof roles)[number];     // "admin" | "user"
```

### `keyof` Operator
```ts
type User = { id: number; name: string };
type UserKey = keyof User;                       // "id" | "name"
type D = keyof { [k: string]: number };          // string | number

const config = { host: "x", port: 80 };
type ConfigKey = keyof typeof config;            // "host" | "port"
```

### `typeof` Type Operator
```ts
const config = { host: "localhost", port: 80 };
type Config = typeof config;                     // { host: string; port: number }

function makeUser() { return { id: 1, name: "Sam" }; }
type User = ReturnType<typeof makeUser>;         // { id: number; name: string }
```
In a **type** position, `typeof` works only on a variable name or property path, not on a call.

### Template Literal Types
```ts
type Dir = "left" | "right";
type Margin = `margin-${Dir}`;                   // "margin-left" | "margin-right"
type Pair = `${"a" | "b"}-${1 | 2}`;             // "a-1" | "a-2" | "b-1" | "b-2"
type EventName<T extends string> = `${T}Changed`;
type E = EventName<"name">;                      // "nameChanged"

type Greeting = `Hello ${string}`;
const g: Greeting = "Hi Sam";   // Error: Type '"Hi Sam"' is not assignable to type '`Hello ${string}`'.
```
Built-in helpers: `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`, `Uncapitalize<S>`.

### Recursive Types
```ts
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type TreeNode = { value: number; children: TreeNode[] };
type DeepReadonly<T> = { readonly [K in keyof T]: DeepReadonly<T[K]> };

type Bad = Bad | string;   // Error: Type alias 'Bad' circularly references itself.
```
Recursion is fine **through an object or array**, and not directly in a union.

### Intersection Types
```ts
type Named = { name: string };
type Aged = { age: number };
type Person = Named & Aged;               // needs both

type N = string & number;                 // never (no value is both)
type Clash = { a: string } & { a: number };   // property a is string & number = never
```
**Branded types** (a very practical use):
```ts
type UserId = string & { readonly __brand: "UserId" };
const id = "u1" as UserId;
function getUser(id: UserId) {}
getUser(id);
getUser("u1");   // Error: Argument of type 'string' is not assignable to parameter of type 'UserId'.
```

### Union Types
```ts
type Id = string | number;
type A = { a: string; shared: number };
type B = { b: boolean; shared: number };
declare const x: A | B;
x.shared;   // OK: common to both
x.a;        // Error: Property 'a' does not exist on type 'A | B'.
```
| Helper | Does |
|---|---|
| `Exclude<T, U>` | Remove members assignable to `U` |
| `Extract<T, U>` | Keep members assignable to `U` |
| `NonNullable<T>` | Remove `null` and `undefined` |

```ts
type T1 = Exclude<"a" | "b" | "c", "a">;   // "b" | "c"
type T2 = Extract<string | number, number>; // number
```
**Autocomplete trick:**
```ts
type Size = "small" | "large" | (string & {});   // suggests the two, accepts any string
```

> ⚠️ **Warning:** Narrowing **doesn't survive** a function call that could change the value, such as a mutable object property after an `await`.

> ⚠️ **Warning:** Complex types can slow the compiler. Keep recursion shallow and readable.

> 🏆 **Golden Rule:** **Narrow with checks, tag your unions, and let `never` prove every case is handled.**







## 🗺️ 20. Mapped Types

### Introduction to Mapped Types
A **mapped type** builds a new object type by **looping over keys**.
```ts
type Flags = { [K in "a" | "b"]: boolean };   // { a: boolean; b: boolean }
```
> Analogy: a **stamp**. It prints the same rule on every key.

### Mapping over Properties
```ts
type Copy<T> = { [K in keyof T]: T[K] };
type User = { id: number; name: string };
type U = Copy<User>;                           // { id: number; name: string }

type Strings<T> = { [K in keyof T]: string };  // every value becomes string
```
`K` takes each key in turn, and `T[K]` is that key's type.

### Optional Properties
```ts
type MyPartial<T> = { [K in keyof T]?: T[K] };
type P = MyPartial<User>;                      // { id?: number; name?: string }
```
This is exactly the built-in `Partial<T>`.

### Readonly Properties
```ts
type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
const u: MyReadonly<User> = { id: 1, name: "Sam" };
u.id = 2;   // Error: Cannot assign to 'id' because it is a read-only property.
```

### Removing Readonly
```ts
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type M = Mutable<{ readonly id: number }>;     // { id: number }
```
`-readonly` **removes** the modifier, and `+readonly` is the same as `readonly`.

### Removing Optional Modifiers
```ts
type MyRequired<T> = { [K in keyof T]-?: T[K] };
type R = MyRequired<{ id?: number; name?: string }>;   // { id: number; name: string }
```
`-?` also removes `undefined` that came from the `?`.

### Key Remapping
Rename or filter keys with **`as`**:
```ts
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};
type G = Getters<{ name: string; age: number }>;
// { getName: () => string; getAge: () => number }

type OmitId<T> = { [K in keyof T as Exclude<K, "id">]: T[K] };      // drop a key
type NoFunctions<T> = { [K in keyof T as T[K] extends Function ? never : K]: T[K] };
```
Mapping a key to **`never`** removes it.

### Mapping with `keyof`
```ts
type Pick2<T, K extends keyof T> = { [P in K]: T[P] };
type Name = Pick2<User, "name">;               // { name: string }

type Rec<K extends string | number | symbol, V> = { [P in K]: V };
type Scores = Rec<"sam" | "ana", number>;       // { sam: number; ana: number }
```
Looping over `keyof T` **preserves** the original `readonly` and `?` modifiers (a "homomorphic" mapped type). Looping over a plain union does not.

### Conditional Mapped Types
```ts
type Nullable<T> = { [K in keyof T]: T[K] | null };

type StringKeys<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];
type SK = StringKeys<{ id: number; name: string; email: string }>;   // "name" | "email"

type PickByType<T, V> = { [K in keyof T as T[K] extends V ? K : never]: T[K] };
type OnlyStrings = PickByType<{ id: number; name: string }, string>;   // { name: string }
```

### Practical Mapped Type Examples
```ts
// Form errors: one optional message per field
type FormErrors<T> = { [K in keyof T]?: string };

// Event handlers: onNameChange, onAgeChange
type Handlers<T> = { [K in keyof T as `on${Capitalize<string & K>}Change`]: (v: T[K]) => void };

// Deep partial
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
```
| Built-in | Same as |
|---|---|
| `Partial<T>` | `{ [K in keyof T]?: T[K] }` |
| `Required<T>` | `{ [K in keyof T]-?: T[K] }` |
| `Readonly<T>` | `{ readonly [K in keyof T]: T[K] }` |
| `Pick<T, K>` | `{ [P in K]: T[P] }` |
| `Omit<T, K>` | `Pick<T, Exclude<keyof T, K>>` |
| `Record<K, V>` | `{ [P in K]: V }` |

> ⚠️ **Warning:** Mapped types work on **types**, not values, and they disappear at run time.

> ⚠️ **Warning:** `DeepPartial` as written also recurses into arrays and functions. Add extra branches if that matters.

> 🏆 **Golden Rule:** **`[K in keyof T]` copies a shape, and the modifiers (`?`, `-?`, `readonly`, `-readonly`) and `as` change it.** Check the built-ins first, because one probably does what you need.






## 🔀 21. Conditional Types

### Introduction to Conditional Types
A conditional type is an **`if` at the type level**: it picks a type based on another type.
```ts
type IsString<T> = T extends string ? true : false;
type A = IsString<"hi">;   // true
type B = IsString<42>;     // false
```

### Conditional Type Syntax
```
T extends U ? TrueType : FalseType
```
It reads as "if `T` is assignable to `U`, use `TrueType`, otherwise `FalseType`."

### The `extends` Keyword
Here `extends` means **"is assignable to,"** not class inheritance.
```ts
type A = "a" extends string ? 1 : 2;          // 1 ("a" is a subtype of string)
type B = string extends "a" ? 1 : 2;          // 2
type C = { id: number; name: string } extends { id: number } ? 1 : 2;   // 1 (more properties still fits)
```

### Nested Conditional Types
```ts
type TypeName<T> =
  T extends string ? "string" :
  T extends number ? "number" :
  T extends boolean ? "boolean" :
  T extends undefined ? "undefined" :
  "object";

type N = TypeName<number>;   // "number"
```
Chain them like `else if`. Deep chains get hard to read, so split them into named helpers.

### Distributive Conditional Types
When `T` is a **bare type parameter** and you pass a **union**, the condition runs **once per member**:
```ts
type ToArray<T> = T extends any ? T[] : never;
type R = ToArray<string | number>;           // string[] | number[]

type NoDist<T> = [T] extends [any] ? T[] : never;   // wrapped in a tuple: no distribution
type R2 = NoDist<string | number>;           // (string | number)[]
```
**The `never` gotcha:**
```ts
type X = IsString<never>;                     // never (an empty union distributes to nothing)
type IsNever<T> = [T] extends [never] ? true : false;
type Y = IsNever<never>;                      // true
```
`Exclude` and `Extract` rely on distribution:
```ts
type Exclude<T, U> = T extends U ? never : T;
type Extract<T, U> = T extends U ? T : never;
```

### The `infer` Keyword
`infer X` **captures** a piece of a type inside the `extends` check:
```ts
type Unwrap<T> = T extends Promise<infer U> ? U : T;
type A = Unwrap<Promise<string>>;   // string
type B = Unwrap<number>;            // number

type FirstChar<S> = S extends `${infer F}${string}` ? F : never;
type C = FirstChar<"hello">;        // "h"
```
`infer` only works in the **`extends` clause** of a conditional type.

### Inferring Function Return Types
```ts
type MyReturnType<T> = T extends (...args: any[]) => infer R ? R : never;
type MyParameters<T> = T extends (...args: infer P) => any ? P : never;

function makeUser(id: number, name: string) { return { id, name }; }
type U = MyReturnType<typeof makeUser>;     // { id: number; name: string }
type P = MyParameters<typeof makeUser>;     // [id: number, name: string]

type Bad = ReturnType<string>;   // Error: Type 'string' does not satisfy the constraint '(...args: any) => any'.
```
The built-ins `ReturnType`, `Parameters`, and `Awaited` are exactly this.

### Inferring Array Element Types
```ts
type ElementType<T> = T extends readonly (infer U)[] ? U : never;
type A = ElementType<string[]>;              // string
type B = ElementType<[number, boolean]>;     // number | boolean

type First<T extends any[]> = T extends [infer H, ...any[]] ? H : never;
type C = First<[1, 2, 3]>;                   // 1

type Awaited2<T> = T extends Promise<infer U> ? Awaited2<U> : T;   // unwrap nested promises
```
For a plain array, `T[number]` does the same job more simply.

### Conditional Types with Generics
Inside a generic function the condition stays **unresolved**, so TypeScript can't check your return:
```ts
function wrap<T>(x: T): T extends string ? number : boolean {
  return (typeof x === "string" ? 1 : false) as any;   // a cast is needed
}
const a = wrap("hi");   // number
const b = wrap(5);      // boolean
```
`infer ... extends` (TypeScript 4.7 and later) adds a constraint to what's captured:
```ts
type FirstString<T> = T extends [infer S extends string, ...unknown[]] ? S : never;
type F = FirstString<["a", 1]>;   // "a"
```
**Often simpler:** overloads (topic 8) give callers precise types without casting inside the body.

### Practical Conditional Types
```ts
// 1. Remove null and undefined
type MyNonNullable<T> = T extends null | undefined ? never : T;

// 2. Keys whose values are functions
type FunctionKeys<T> = { [K in keyof T]: T[K] extends (...a: any[]) => any ? K : never }[keyof T];

// 3. API result: a list gives items, anything else gives the item itself
type Item<T> = T extends readonly (infer U)[] ? U : T;

// 4. Make some properties optional, depending on a rule
type Flatten<T> = T extends any[] ? T[number] : T;

type Q = Flatten<string[]>;     // string
type W = Flatten<number>;       // number
```
| Built-in | Idea |
|---|---|
| `Exclude<T, U>` | Remove union members |
| `Extract<T, U>` | Keep union members |
| `NonNullable<T>` | Remove `null` and `undefined` |
| `ReturnType<F>` | Infer a return type |
| `Parameters<F>` | Infer a parameter tuple |
| `Awaited<T>` | Unwrap promises |

> ⚠️ **Warning:** Conditional types run **only on types**. At run time, nothing checks them.

> ⚠️ **Warning:** Distribution surprises people. Wrap in `[T]` to turn it off.

> ⚠️ **Warning:** Very deep conditional types can hit the compiler's recursion limit and slow editors. Prefer a built-in or a simpler design.

> 🏆 **Golden Rule:** **`T extends U ? X : Y` decides by assignability, `infer` captures parts, and unions distribute unless you wrap them.**






## 🧰 22. Utility Types

Built-in **generic types** that transform other types. Most are small mapped or conditional types (topics 20 and 21).

The examples use:
```ts
type User = { id: number; name: string; email?: string };
```

### `Partial<T>`
Every property becomes **optional**.
```ts
type P = Partial<User>;   // { id?: number; name?: string; email?: string }
function update(id: number, changes: Partial<User>) {}
```

### `Required<T>`
Every property becomes **required**.
```ts
type R = Required<User>;  // { id: number; name: string; email: string }
```

### `Readonly<T>`
```ts
const u: Readonly<User> = { id: 1, name: "Sam" };
u.id = 2;   // Error: Cannot assign to 'id' because it is a read-only property.
```
It is **shallow**: nested objects stay mutable.

### `Record<K, V>`
```ts
type Scores = Record<"sam" | "ana", number>;   // { sam: number; ana: number }
const byId: Record<string, User> = {};
const bad: Scores = { sam: 1 };
// Error: Property 'ana' is missing in type '{ sam: number; }' but required in type 'Scores'.
```

### `Pick<T, K>`
```ts
type Card = Pick<User, "id" | "name">;   // { id: number; name: string }
type X = Pick<User, "nope">;             // Error: Type '"nope"' does not satisfy the constraint 'keyof User'.
```

### `Omit<T, K>`
```ts
type NoEmail = Omit<User, "email">;      // { id: number; name: string }
type Oops = Omit<User, "nope">;          // No error! It just returns User
```
`Omit` doesn't check that the key exists, so typos slip through.

### `Exclude<T, U>`
```ts
type A = Exclude<"a" | "b" | "c", "a">;    // "b" | "c"
```

### `Extract<T, U>`
```ts
type B = Extract<string | number | (() => void), Function>;   // () => void
```

### `NonNullable<T>`
```ts
type C = NonNullable<string | null | undefined>;   // string
```

### `Parameters<F>`
```ts
function send(to: string, body: string, urgent?: boolean) {}
type P = Parameters<typeof send>;   // [to: string, body: string, urgent?: boolean]
```

### `ConstructorParameters<C>`
```ts
class Point { constructor(public x: number, public y: number) {} }
type CP = ConstructorParameters<typeof Point>;   // [x: number, y: number]
```

### `ReturnType<F>`
```ts
function makeUser() { return { id: 1, name: "Sam" }; }
type U = ReturnType<typeof makeUser>;    // { id: number; name: string }
```

### `InstanceType<C>`
```ts
type I = InstanceType<typeof Point>;     // Point
```

### `Awaited<T>`
```ts
type A = Awaited<Promise<string>>;                 // string
type B = Awaited<Promise<Promise<number>>>;        // number (unwraps nested)
type C = Awaited<boolean | Promise<number>>;       // number | boolean
type D = Awaited<ReturnType<typeof fetch>>;        // Response
```

### `ThisParameterType<F>`
```ts
function toHex(this: Number) { return this.toString(16); }
type T = ThisParameterType<typeof toHex>;   // Number
```
It gives the declared `this` type (or `unknown` if none).

### `OmitThisParameter<F>`
```ts
const fiveToHex: OmitThisParameter<typeof toHex> = toHex.bind(5);
fiveToHex();   // "5"
```
It removes the `this` parameter, which is handy after `.bind`.

### `ThisType<T>`
A **marker** that sets `this` inside object-literal methods. It needs `noImplicitThis` (part of `strict`).
```ts
type Descriptor<D, M> = { data?: D; methods?: M & ThisType<D & M> };

function makeObject<D, M>(desc: Descriptor<D, M>): D & M {
  return { ...(desc.data ?? {}), ...(desc.methods ?? {}) } as D & M;
}
const obj = makeObject({
  data: { x: 0, y: 0 },
  methods: {
    moveBy(dx: number, dy: number) { this.x += dx; this.y += dy; },   // this: { x; y } & methods
  },
});
obj.moveBy(5, 5);
```
It adds **no** type by itself, it only changes what `this` means.

### `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize`
String transforms, built into the compiler:
```ts
type U = Uppercase<"hello">;       // "HELLO"
type L = Lowercase<"HELLO">;       // "hello"
type C = Capitalize<"hello">;      // "Hello"
type N = Uncapitalize<"Hello">;    // "hello"
type Handler = `on${Capitalize<"click" | "hover">}`;   // "onClick" | "onHover"
```

### Choosing one
| You want to... | Use |
|---|---|
| Make all fields optional or required | `Partial`, `Required` |
| Freeze a shape | `Readonly` |
| Build a map type | `Record` |
| Keep or drop certain keys | `Pick`, `Omit` |
| Filter a union | `Exclude`, `Extract`, `NonNullable` |
| Get types from a function or class | `Parameters`, `ReturnType`, `ConstructorParameters`, `InstanceType` |
| Unwrap promises | `Awaited` |
| Change string literal casing | `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize` |

> ⚠️ **Warning:** They are all **type-level only** and vanish at run time.

> ⚠️ **Warning:** `Partial`, `Readonly`, and `Required` are **shallow**. Write a recursive version for nested objects (topic 20).

> 🏆 **Golden Rule:** **Derive types from one source of truth** (`Omit<User, "id">` for a create form) so they can never drift apart.







## ⚙️ 23. TypeScript Compiler

### TypeScript Compiler (`tsc`)
`tsc` reads your `.ts` files, **checks** them, and **writes** `.js` (and optionally `.d.ts`) files.
| Command | Does |
|---|---|
| `npx tsc` | Compile using `tsconfig.json` |
| `npx tsc --noEmit` | Only check types |
| `npx tsc --watch` | Re-run on every change |
| `npx tsc --build` (`-b`) | Build project references (topic 24) |
| `npx tsc --showConfig` | Print the final settings |
| `npx tsc --listFiles` | Show every file it reads |
| `npx tsc --version` | Show the installed version |

### Compilation Process
```
.ts source → parse → bind → type-check → emit (.js, .d.ts, .map)
```
| Stage | Does |
|---|---|
| **Parse** | Turn text into a syntax tree |
| **Bind** | Connect names to their declarations |
| **Check** | Find type errors |
| **Emit** | Remove types, rewrite newer syntax, write files |
You can run just the check (`--noEmit`), or skip it and only transpile (below).

### Type Checking
```ts
// src/index.ts
const n: number = "a";
```
```bash
npx tsc --noEmit
```
**Output:**
```
src/index.ts:1:7 - error TS2322: Type 'string' is not assignable to type 'number'.

1 const n: number = "a";
        ~

Found 1 error in src/index.ts:1
```
The code `TS2322` is searchable. Checking is **separate** from running your program.

### Transpilation
**Transpiling** turns TypeScript into JavaScript **without checking types**. Types are erased and newer syntax may be rewritten for your `target`.
| Tool | Type checks? | Speed |
|---|---|---|
| `tsc` | ✅ | Good |
| esbuild, swc, Babel, `tsx`, Vite | ❌ | Very fast |
| Node's type stripping | ❌ | Instant |
The usual setup: a fast tool **builds and runs**, and `tsc --noEmit` **checks** in CI. The `isolatedModules` option makes `tsc` warn about code that a file-by-file transpiler can't handle.

### Compiler Options
Set them in `tsconfig.json` (topic 24) or on the command line (the command line wins):
```bash
npx tsc --target es2022 --strict --outDir dist
```
| Group | Examples |
|---|---|
| Output | `target`, `module`, `outDir`, `sourceMap`, `declaration` |
| Checks | `strict`, `noImplicitAny`, `noUncheckedIndexedAccess` |
| Modules | `moduleResolution`, `paths`, `esModuleInterop` |
| Files | `include`, `exclude`, `rootDir` |
Use `npx tsc --help --all` to list every option.

### Target Configuration
`target` chooses **which JavaScript version to emit**. Newer syntax is rewritten only if it's **newer than the target**.
```ts
const city = user?.address?.city ?? "unknown";
```
| `target` | Emitted code |
|---|---|
| `es2022` | Unchanged |
| `es2019` | Rewritten into longer equivalent code (no `?.` or `??` in es2019) |
`target` changes **syntax**, and the **library types** come from the `lib` option (for example `"lib": ["es2023"]`). In TypeScript 6, `es5` is deprecated.

### Module Configuration
`module` decides how `import` and `export` are emitted.
```ts
export const a = 1;
```
| `module` | Output |
|---|---|
| `esnext` or `es2022` | `export const a = 1;` (unchanged) |
| `commonjs` | `exports.a = 1;` (with a few `__esModule` lines) |
| `nodenext` | Follows your `package.json` (`"type": "module"` means ESM, otherwise CommonJS) |
Match it to **where the code runs**: Node uses `nodenext`, and bundlers usually use `esnext` with `moduleResolution: bundler`.

### Source Maps
```bash
npx tsc --sourceMap
```
Writes `index.js.map`, so stack traces and debuggers show your **`.ts`** lines.
```bash
node --enable-source-maps dist/index.js
```
| Option | Does |
|---|---|
| `sourceMap` | A separate `.js.map` file |
| `inlineSourceMap` | Embeds the map in the `.js` |
| `declarationMap` | Maps `.d.ts` back to `.ts`, so "Go to definition" lands in your source |

### Declaration Files
```bash
npx tsc --declaration --emitDeclarationOnly --outDir types
```
Writes `.d.ts` files (types only), so other projects can consume your library with full types (topic 16). `emitDeclarationOnly` pairs well with a bundler that produces the JavaScript.

### Watch Mode
```bash
npx tsc --watch
```
**Output:**
```
[10:30:00 AM] Starting compilation in watch mode...
[10:30:02 AM] Found 0 errors. Watching for file changes.
```
It re-checks only what changed, which makes it fast. Use `tsc -b --watch` with project references.

### No Emit
```bash
npx tsc --noEmit
```
Checks types but writes **nothing**. Use it when a bundler or runner does the building, and in CI as a type check gate.

### Strict Mode
`"strict": true` switches on a family of checks:
| Flag | Catches |
|---|---|
| `noImplicitAny` | Variables and parameters that silently become `any` |
| `strictNullChecks` | `null` and `undefined` used as values |
| `strictFunctionTypes` | Unsafe function parameter compatibility |
| `strictBindCallApply` | Wrong arguments to `bind`, `call`, `apply` |
| `strictPropertyInitialization` | Class properties that are never set |
| `noImplicitThis` | `this` of an unknown type |
| `alwaysStrict` | Emits `"use strict"` |
| `useUnknownInCatchVariables` | `catch (e)` is `unknown`, not `any` |
| `strictBuiltinIteratorReturn` | Stricter built-in iterator return types |
New projects should start strict. TypeScript 6 turns it on by default (topic 24).

### Error Handling
**Exit codes:** `0` means no errors, and a **non-zero** code means errors were found, which is what CI uses to fail a build.
| Tool | Effect |
|---|---|
| `noEmitOnError: true` | Don't write JavaScript if there are errors |
| `// @ts-expect-error` | Expect an error on the next line, and **complain if there isn't one** |
| `// @ts-ignore` | Silently ignore the next line |
| `// @ts-nocheck` | Skip a whole file |
| `skipLibCheck: true` | Don't type-check `.d.ts` files in `node_modules` |
```ts
// @ts-expect-error  legacy API returns the wrong type
const n: number = legacy();
```
> ⚠️ **Warning:** By default `tsc` **still emits JavaScript despite type errors**. Don't assume `dist/` is clean because it exists.

> ⚠️ **Warning:** Prefer `@ts-expect-error` to `@ts-ignore`, because it tells you when the comment is no longer needed.

> 🏆 **Golden Rule:** **`tsc --noEmit` is your safety net.** Let any fast tool run the code, and let `tsc` decide whether it's correct.









## 📄 24. TypeScript Configuration (tsconfig)

> **Version note:** TypeScript **6.0** changed many defaults and deprecated old options (which **TypeScript 7** removes). Tutorials from before 2026 may not match.
> | Setting | Before 6.0 | TypeScript 6.0 |
> |---|---|---|
> | `strict` | off | **on** |
> | `target` | `es5` (old default) | `es2025` |
> | `module` | `commonjs` | `esnext` |
> | `moduleResolution` | `node10` | `bundler` (derived from `module`) |
> | `rootDir` | Inferred from your files | The **folder of `tsconfig.json`** |
> | `types` | Every `@types/*` package | **None**: list them yourself |
> | `baseUrl`, `target: es5`, `moduleResolution: node10` | Normal | **Deprecated** |
> The safe habit: **set the important options explicitly**, so your build doesn't depend on a version's defaults.

### Creating `tsconfig.json`
```bash
npx tsc --init
```
It writes a starter file. Check what it contains in your version.
```json
{
  "compilerOptions": { },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```
| Top-level key | Does |
|---|---|
| `compilerOptions` | All compiler settings |
| `include`, `exclude`, `files` | Which files belong to the project |
| `extends` | Inherit from another config |
| `references` | Link to other projects (below) |
The file allows **comments and trailing commas**.
```json
{ "extends": "./tsconfig.base.json" }
```

### A good starting point for Node
```json
{
  "compilerOptions": {
    "target": "es2022",
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "types": ["node"],
    "skipLibCheck": true,
    "sourceMap": true,
    "declaration": true
  },
  "include": ["src"]
}
```
`"types": ["node"]` needs `npm i -D @types/node`. Without it on TypeScript 6, code using `process` fails with `Cannot find name 'process'. Do you need to install type definitions for node?`.

### Compiler Options
They go inside `compilerOptions`. `npx tsc --showConfig` prints the **effective** result, including defaults. The most used ones are below.

### Target
```json
"target": "es2022"
```
Which JavaScript version is emitted (topic 23). Choose what your **runtime supports**: Node 20 or newer supports `es2022`.

### Module
```json
"module": "nodenext"
```
`nodenext` for Node, `esnext` for bundlers, `commonjs` only if you truly need CommonJS output.

### Module Resolution
How `import "./x"` and `import "pkg"` are **found**.
| Value | Use for |
|---|---|
| `nodenext` | **Node.js**. Relative ESM imports need **file extensions** |
| `bundler` | Vite, webpack, esbuild. Extensionless imports are fine |
| `node10`, `classic` | Deprecated |
```ts
import { x } from "./util";
// Error (nodenext + ESM): Relative import paths need explicit file extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './util.js'?
import { x } from "./util.js";   // write .js even though the file is util.ts
```

### Root Directory
```json
"rootDir": "src"
```
The folder that holds your source. It decides the **output layout**. On TypeScript 6, leaving it out makes `src/index.ts` compile to `dist/src/index.js` (an extra `src` folder), because it now defaults to the tsconfig's folder. Set it explicitly.
```
Error: File '.../other/a.ts' is not under 'rootDir' '.../src'. 'rootDir' is expected to contain all source files.
```

### Output Directory
```json
"outDir": "dist"
```
Where compiled files go. Keep it **out of Git** (`.gitignore`) and out of `include`.

### Include
```json
"include": ["src/**/*", "types/**/*.d.ts"]
```
| Pattern | Matches |
|---|---|
| `*` | Any file name part |
| `?` | One character |
| `**/` | Any folders, any depth |
With no `include`, it takes everything under the config's folder.

### Exclude
```json
"exclude": ["node_modules", "dist", "**/*.test.ts"]
```
It **only filters `include`**. A file that is excluded but **imported** by an included file is still compiled. The defaults already skip `node_modules` and your `outDir`.

### Strict Mode
```json
"strict": true
```
Turns on the family from topic 23. You can turn one off: `"strict": true, "strictPropertyInitialization": false`. Extra checks worth adding: `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`.

### No Implicit Any
```ts
function double(x) { return x * 2; }
// Error: Parameter 'x' implicitly has an 'any' type.
function ok(x: number) { return x * 2; }
```

### Strict Null Checks
```ts
const link = document.querySelector("a");
link.href;     // Error: 'link' is possibly 'null'.
link?.href;    // OK
```
Without this flag, `null` and `undefined` silently belong to **every** type, and that's the source of many "cannot read properties of null" crashes.

### Source Maps
```json
"sourceMap": true
```
Run with `node --enable-source-maps` to get `.ts` lines in stack traces (topic 23).

### Declaration Generation
```json
"declaration": true,
"declarationMap": true
```
Emits `.d.ts` files next to the JavaScript. Required for libraries, and implied by `composite`.

### Path Aliases
```json
"paths": { "@/*": ["./src/*"] }
```
```ts
import { db } from "@/lib/db";      // instead of "../../../lib/db"
```
The paths are **relative to the tsconfig**. `baseUrl` is **deprecated** in TypeScript 6, so don't add it.
> ⚠️ `paths` affects **type checking only**. The emitted JavaScript keeps `"@/lib/db"`, so Node can't find it. Make the runtime understand it: a bundler alias, `tsx` (reads your tsconfig paths), a path-rewriting tool, or Node subpath imports (`"imports"` in `package.json`, with `#/` prefixes supported by TypeScript 6).

### Project References
Split a big codebase into **smaller projects** that build in order and incrementally.
```
repo/
├── tsconfig.json          (root: references both)
├── packages/core/tsconfig.json
└── packages/app/tsconfig.json
```
`packages/core/tsconfig.json`:
```json
{
  "compilerOptions": { "composite": true, "outDir": "dist", "rootDir": "src" },
  "include": ["src"]
}
```
`packages/app/tsconfig.json`:
```json
{
  "compilerOptions": { "composite": true, "outDir": "dist", "rootDir": "src" },
  "references": [{ "path": "../core" }],
  "include": ["src"]
}
```
Root `tsconfig.json`:
```json
{ "files": [], "references": [{ "path": "packages/core" }, { "path": "packages/app" }] }
```
```bash
npx tsc -b            # build in dependency order, skip what's up to date
npx tsc -b --watch
npx tsc -b --clean
```
| `composite: true` means | |
|---|---|
| `declaration` is on | Other projects read the `.d.ts` files |
| All files must be matched by `include` | Otherwise a build error |
| Incremental builds | A `.tsbuildinfo` file remembers what's done |
A missing `composite` in a referenced project gives: `Referenced project '.../core' must have setting "composite": true.`

> ⚠️ **Warning:** Don't copy a `tsconfig.json` from an old tutorial without reading it. Deprecated options (`baseUrl`, `target: es5`, `node10`) stop working in TypeScript 7.

> ⚠️ **Warning:** Use `npx tsc --showConfig` when a setting seems to be ignored. An `extends` chain may be overriding it.

> 🏆 **Golden Rule:** **Set `target`, `module`, `moduleResolution`, `rootDir`, `outDir`, `strict`, and `types` explicitly.** Then your project behaves the same on any TypeScript version.