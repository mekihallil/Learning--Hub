## 🔐 11. Access Modifiers

### Public
```ts
class User {
  public name = "Sam";       // "public" is optional
}
new User().name;             // OK anywhere
```

### Private
```ts
class Account {
  private balance = 100;
  #pin = 1234;               // JavaScript's real private field
  show() { return this.balance; }
}
const a = new Account();
a.balance;     // Error: Property 'balance' is private and only accessible within class 'Account'.
a["balance"];  // Allowed: bracket notation is TypeScript's deliberate escape hatch
a.#pin;        // Error: Property '#pin' is not accessible outside class 'Account' because it has a private identifier.
```
`private` exists **only at compile time**. `#` is enforced by JavaScript at run time.

### Protected
```ts
class Base { protected secret = "x"; }
class Child extends Base { read() { return this.secret; } }  // OK
new Base().secret;   // Error: Property 'secret' is protected and only accessible within class 'Base' and its subclasses.
```
**A gotcha:** a subclass can use a protected member only through **its own type**:
```ts
class B extends Base {
  peek(other: Base) { return other.secret; }
  // Error: Property 'secret' is protected and only accessible through an instance of class 'B'. This is an instance of class 'Base'.
}
```

### Readonly
```ts
class Order {
  readonly id: number;
  readonly items: string[] = [];
  constructor(id: number) { this.id = id; }   // assign in the declaration or constructor only
  reset() { this.id = 0; }                     // Error: Cannot assign to 'id' because it is a read-only property.
}
new Order(1).items.push("a");   // Allowed: readonly freezes the reference, not the array
```
`readonly` combines with the others: `private readonly`, `public readonly`.

### Default Access Modifier
Every member is **`public` unless you say otherwise**, including constructors and methods.
```ts
class A { x = 1; hello() {} }       // both public
```
Modifiers are erased in the JavaScript output, so nothing at run time is `private`.

### Access Modifiers in Constructors
```ts
class Db {
  private static instance?: Db;
  private constructor() {}                           // nobody outside can call new
  static get(): Db { return (Db.instance ??= new Db()); }   // the singleton pattern
}
new Db();   // Error: Constructor of class 'Db' is private and only accessible within the class declaration.

class Base { protected constructor() {} }            // only subclasses can create it
new Base(); // Error: Constructor of class 'Base' is protected and only accessible within the class declaration.
```

### Access Modifiers in Inheritance
A child may **widen** access but never **narrow** it:
```ts
class Base { protected x = 1; public y = 2; private z = 3; }
class Child extends Base {
  public x = 1;      // OK: protected becomes public
  private y = 2;     // Error: Class 'Child' incorrectly extends base class 'Base'. Property 'y' is private in type 'Child' but not in type 'Base'.
  peek() { return this.z; }  // Error: Property 'z' is private and only accessible within class 'Base'.
}
```

### Parameter Properties
```ts
class User {
  constructor(private name: string, public readonly id: number) {}
}
// Declares both properties and assigns them
```
Not erasable syntax, so Node's type stripping rejects it (topic 1).

### Public vs Private vs Protected
| | Same class | Subclass | Outside |
|---|---|---|---|
| `public` | ✅ | ✅ | ✅ |
| `protected` | ✅ | ✅ | ❌ |
| `private` | ✅ | ❌ | ❌ |
| `#field` | ✅ | ❌ | ❌ (**also at run time**) |

> ⚠️ **Warning:** `private` stops TypeScript code, not JavaScript callers. Use `#` for real secrecy.

> 🏆 **Golden Rule:** **Start with `private` and open up only what callers need.**