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