## 🧰 12. Getters and Setters

### Introduction to Getters and Setters
**Accessors** look like properties but **run code** when read or written.

### Getter Methods
```ts
class Person {
  constructor(private first: string, private last: string) {}
  get fullName(): string { return `${this.first} ${this.last}`; }
}
const p = new Person("Sam", "Lee");
p.fullName;     // "Sam Lee" (no parentheses)
```
A getter takes **no parameters** and must return a value.

### Setter Methods
```ts
class Temp {
  private _c = 0;
  set celsius(v: number) { this._c = v; }     // exactly one parameter, no return type
}
new Temp().celsius = 100;
```

### Using `get` and `set`
```ts
class Temp {
  private _c = 0;
  get celsius(): number { return this._c; }
  set celsius(v: number) { this._c = v; }
  get fahrenheit(): number { return this._c * 1.8 + 32; }
}
const t = new Temp();
t.celsius = 100;
t.fahrenheit;     // 212
```
Convention: store the value in `_name` or `#name`, expose `name`. Since TypeScript 5.1, a getter and setter may have **unrelated types**.

### Property Validation
```ts
class User {
  private _age = 0;
  get age() { return this._age; }
  set age(v: number) {
    if (!Number.isInteger(v) || v < 0) throw new RangeError("Invalid age");
    this._age = v;
  }
}
new User().age = -5;   // run-time RangeError: Invalid age
```
Types stop `"abc"`, and the setter stops `-5`.

### Encapsulation
```ts
class Account {
  #cents = 0;
  get balance() { return this.#cents / 100; }
  deposit(amount: number) { this.#cents += Math.round(amount * 100); }
}
```
Callers use `balance` and `deposit`. You can change the internal storage later without breaking them.

### Readonly Access through Getters
```ts
class Circle {
  constructor(private radius: number) {}
  get area() { return Math.PI * this.radius ** 2; }   // computed, read-only
}
new Circle(2).area = 5;   // Error: Cannot assign to 'area' because it is a read-only property.
```
A **getter with no setter** is read-only.

### Getters and Setters with Inheritance
```ts
class Base {
  private _v = 0;
  get v() { return this._v; }
  set v(x: number) { this._v = x; }
}
class Child extends Base {
  override get v() { return 99; }       // overrides the getter only
}
const c = new Child();
c.v = 5;   // Error: Cannot assign to 'v' because it is a read-only property.
```
Overriding **one** half hides the other, so **override both**.
```ts
class Bad extends Base { v = 1; }
// Error: 'v' is defined as an accessor in class 'Base', but is overridden here in 'Bad' as an instance property.
```

### Gotcha: accessors are not own properties
```ts
JSON.stringify(new Circle(2));   // "{}"   (getters live on the prototype, so they're skipped)
```

> ⚠️ **Warning:** Keep getters **cheap and side-effect free**, because callers expect a property read to be fast.

> ⚠️ **Warning:** A setter that silently clamps or ignores bad input hides bugs. Throw instead.

> 🏆 **Golden Rule:** **Use accessors to validate input and expose computed values.** Don't write them when a plain property is enough.




## 🧱 13. Static Members

### Introduction to Static Members
**Static** members belong to the **class itself**, not to each instance.

### Static Properties
```ts
class MathUtil {
  static readonly PI = 3.14159;
}
class User {
  static count = 0;
  constructor() { User.count++; }
}
new User(); new User();
User.count;    // 2
```

### Static Methods
```ts
class User {
  constructor(public name: string) {}
  static create(name: string) { return new User(name); }   // a factory
}
const u = User.create("Sam");
```

### Static Blocks
```ts
class Config {
  static values: string[];
  static {
    Config.values = ["a", "b"];     // runs once, when the class is defined
  }
}
```
Good for setup that needs a few statements.

### Accessing Static Members
```ts
User.count;                       // via the class
new User().count;                 // Error: Property 'count' does not exist on type 'User'. Did you mean to access the static member 'User.count' instead?
```
Inside the class: `User.count`. In a **static method**, `this` is the class itself. From an instance method:
```ts
(this.constructor as typeof User).count;
```

### Static vs Instance Members
| | Instance | Static |
|---|---|---|
| Belongs to | Each object | The class |
| Reached with | `obj.member` | `ClassName.member` |
| Has `this` of | The instance | The class |
| Typical use | Per-object data | Counters, constants, factories, helpers |

### Static Members in Inheritance
```ts
class Animal { static count = 0; static kind() { return "animal"; } }
class Dog extends Animal {}

Dog.kind();       // "animal" (inherited)
Animal.count = 5;
Dog.count;        // 5       (reads through to the parent)
Dog.count = 9;    // creates Dog's OWN copy
Animal.count;     // 5       (unchanged)
```
**Factory that works in subclasses:**
```ts
class Shape { static create() { return new this(); } }
class Circle extends Shape {}
Circle.create() instanceof Circle;   // true
```
Reserved names clash with function properties:
```ts
class User { static name = "x"; }
// Error: Static property 'name' conflicts with built-in property 'Function.name' of constructor function 'User'.
```

### Static Members with Generics
```ts
class Box<T> {
  constructor(public value: T) {}
  static of<U>(value: U): Box<U> { return new Box(value); }   // its own type parameter
  static empty: T;
  // Error: Static members cannot reference class type parameters.
}
const b = Box.of(42);   // Box<number>
```
A static member exists **once for the class**, not once per `T`, so it can't use `T`.

> ⚠️ **Warning:** Static state is **global state**. It makes tests harder and can leak between requests in a server.

> ⚠️ **Warning:** `Dog.count++` on an inherited static creates a **separate** counter on `Dog`.

> 🏆 **Golden Rule:** **Use statics for things that belong to the class as a whole**, such as constants and factories, and instances for per-object data.





## 🏗️ 14. Abstract Classes

### Introduction to Abstract Classes
An **abstract class** is a base class you **can't instantiate**. It holds shared code and **demands** that subclasses fill in the gaps.

### Declaring Abstract Classes
```ts
abstract class Shape {
  describe() { return `Area: ${this.area()}`; }   // shared code
  abstract area(): number;                         // a gap for children
}
new Shape();   // Error: Cannot create an instance of an abstract class.
```

### Abstract Properties
```ts
abstract class Animal {
  abstract readonly sound: string;
  abstract get legs(): number;                     // abstract accessor
  speak() { return this.sound; }
}
```

### Abstract Methods
```ts
abstract class Shape { abstract area(): number; }   // no body
class Plain { abstract area(): number; }
// Error: Abstract methods can only appear within an abstract class.
```

### Implementing Abstract Methods
```ts
class Square extends Shape {
  constructor(private side: number) { super(); }
  area() { return this.side ** 2; }
}
class Broken extends Shape {}
// Error: Non-abstract class 'Broken' does not implement inherited abstract member 'area' from class 'Shape'.
```

### Extending Abstract Classes
```ts
abstract class Polygon extends Shape {            // still abstract, so it needn't implement area()
  abstract sides(): number;
}
class Triangle extends Polygon {                  // the concrete class implements everything
  area() { return 1; }
  sides() { return 3; }
}
```
Only the **last, concrete** class must implement every abstract member.

### Abstract Class Constructors
```ts
abstract class Base {
  constructor() { this.init(); }
  abstract init(): void;
}
class Child extends Base {
  value = 5;
  init() { console.log(this.value); }
}
new Child();   // prints: undefined
```
The parent's constructor runs **before** the child's fields are set. Don't call abstract methods from a constructor.

### Abstract Classes vs Regular Classes
| | Regular | Abstract |
|---|---|---|
| `new` it directly | ✅ | ❌ |
| Can contain abstract members | ❌ | ✅ |
| Can contain real code | ✅ | ✅ |
| Exists at run time | ✅ | ✅ (`instanceof` works) |

### Abstract Classes vs Interfaces
| | Abstract class | Interface |
|---|---|---|
| Holds **implemented** code | ✅ | ❌ |
| Has **constructors, private/protected** | ✅ | ❌ |
| Extend/implement many | Extend **one** | Implement **many** |
| Exists in JavaScript | ✅ | ❌ (erased) |
| Best for | A shared base with common behavior | A contract |

> ⚠️ **Warning:** `abstract` is **TypeScript only**. At run time, someone can still call the JavaScript class directly.

> ⚠️ **Warning:** Prefer a small interface when there's no shared code to inherit.

> 🏆 **Golden Rule:** **Use an abstract class when subclasses share code plus a required skeleton.** Use an interface when you only need the shape.






## 📋 15. Interfaces

### Introduction to Interfaces
An **interface** names a **shape** that objects, functions, or classes must have. It exists **only at compile time** and disappears from the JavaScript.

### Interface Declaration
```ts
interface User {
  id: number;
  name: string;
}
const u: User = { id: 1, name: "Sam" };
```

### Interface Properties
```ts
const bad: User = { id: 1 };
// Error: Property 'name' is missing in type '{ id: number; }' but required in type 'User'.
```

### Optional Properties
```ts
interface User { id: number; email?: string }   // email: string | undefined
```

### Readonly Properties
```ts
interface Point { readonly x: number; readonly y: number }
const p: Point = { x: 1, y: 2 };
p.x = 5;   // Error: Cannot assign to 'x' because it is a read-only property.
```

### Interface Methods
```ts
interface Logger {
  log(msg: string): void;               // method syntax
  warn: (msg: string) => void;          // property syntax
}
```
Both work. Under `strictFunctionTypes`, **property** syntax is checked more strictly than method syntax.

### Function Interfaces
```ts
interface Add { (a: number, b: number): number }          // call signature
const add: Add = (a, b) => a + b;

interface Factory { new (name: string): User }             // construct signature
```

### Extending Interfaces
```ts
interface Animal { name: string }
interface Dog extends Animal { breed: string }
const d: Dog = { name: "Rex", breed: "Lab" };

interface Bad extends Animal { name: number }
// Error: Interface 'Bad' incorrectly extends interface 'Animal'. Types of property 'name' are incompatible.
```

### Multiple Interface Inheritance
```ts
interface Walker { walk(): void }
interface Swimmer { swim(): void }
interface Amphibian extends Walker, Swimmer {}

interface A { x: string }
interface B { x: number }
interface C extends A, B {}
// Error: Interface 'C' cannot simultaneously extend types 'A' and 'B'. Named property 'x' of types 'A' and 'B' are not identical.
```

### Implementing Interfaces in Classes
```ts
class Dog implements Animal {
  constructor(public name: string) {}
}
```
`implements` only **checks** the shape. It adds no code and doesn't change the class's types (topic 10).

### Generic Interfaces
```ts
interface ApiResponse<T> { data: T; error?: string }
const r: ApiResponse<User[]> = { data: [] };

interface Repo<T extends { id: number }> {
  find(id: number): T | undefined;
  save(item: T): void;
}
```

### Interface Index Signatures
```ts
interface Dictionary { [key: string]: number }
interface Bad {
  [key: string]: number;
  name: string;
  // Error: Property 'name' of type 'string' is not assignable to 'string' index type 'number'.
}
```
Every named property must fit the index signature.

### Interface vs Type Alias
| | `interface` | `type` |
|---|---|---|
| Object shapes | ✅ | ✅ |
| Extend | `extends` (clear errors) | `&` |
| Merge by repeating the name | ✅ | ❌ |
| Unions, tuples, primitives, mapped types | ❌ | ✅ |
| Implemented by classes | ✅ | ✅ (if an object type) |

Use `interface` for public object shapes and `type` for the rest.

### Interface Declaration Merging
```ts
interface User { name: string }
interface User { age: number }          // merged into one interface
const u: User = { name: "Sam", age: 30 };

interface Clash { x: string }
interface Clash { x: number }
// Error: Subsequent property declarations must have the same type. Property 'x' must be of type 'string', but here has type 'number'.
```

> ⚠️ **Warning:** Interfaces are **erased**. You can't check one with `instanceof`. Use a type guard (topic 3).

> ⚠️ **Warning:** Accidental merging (two files declaring the same interface name) silently combines them.

> 🏆 **Golden Rule:** **An interface is a contract.** Keep it small, and let classes and objects satisfy it.






## 🔀 16. Declaration Merging

### Introduction to Declaration Merging
When two declarations share a **name**, the compiler **merges** them into one definition.
| Combination | Merges? |
|---|---|
| interface + interface | ✅ |
| namespace + namespace | ✅ |
| namespace + class, function, or enum | ✅ (namespace **after** it) |
| class + class | ❌ `Duplicate identifier` |
| type alias + type alias | ❌ |

### Interface Merging
```ts
interface Cloner { clone(a: string): string }
interface Cloner { clone(a: number): number }
// Merged: clone(a: number): number; clone(a: string): string;   (later blocks come first)
```

### Namespace Merging
```ts
namespace Shapes { export const pi = 3.14; }
namespace Shapes { export function area(r: number) { return Shapes.pi * r * r; } }
Shapes.area(2);
```
Only **exported** members are visible across blocks. Namespaces generate run-time code, so they aren't erasable, and ES modules are the modern replacement.

### Class and Namespace Merging
```ts
class Album { label = new Album.Label(); }
namespace Album { export class Label {} }     // adds an inner class

namespace Late { }
class Late { }
// Error: A namespace declaration cannot be located prior to a class or function with which it is merged.
```

### Function and Namespace Merging
```ts
function buildLabel(name: string) { return buildLabel.prefix + name; }
namespace buildLabel { export let prefix = "Hello, "; }   // properties on a function
buildLabel("Sam");
```

### Enum and Namespace Merging
```ts
enum Color { Red, Green }
namespace Color {
  export function parse(s: string): Color { return Color[s as keyof typeof Color]; }
}
Color.parse("Green");   // 1
```

### Module Augmentation
Add to a **module's existing types**:
```ts
// math.ts
export interface Options { precision: number }

// extra.ts
import "./math";
declare module "./math" {
  interface Options { rounding?: "up" | "down" }
}
```
The file must be a **module** (it has an `import` or `export`). You can **add** to existing declarations, not create new top-level ones, and default exports can't be augmented.

### Global Augmentation
```ts
// types.d.ts
export {};
declare global {
  interface Window { appVersion: string }
  namespace Express {
    interface Request { userId?: string }       // the common Express pattern
  }
}
```
Without `export {}`:
```
Error: Augmentations for the global scope can only be directly nested in external modules or ambient module declarations.
```
This only changes the **types**. You still add real run-time code yourself.

### Declaration Files (`.d.ts`)
A `.d.ts` holds **types only, no code**:
```ts
// logger.d.ts
export declare function log(msg: string): void;
export interface LogOptions { level: "info" | "warn" }
```
| Source | Where they come from |
|---|---|
| `"declaration": true` | `tsc` writes `.d.ts` next to your compiled JavaScript |
| `@types/*` packages | Community types for JavaScript libraries (`npm i -D @types/node`) |
| A `types` field in `package.json` | The library ships its own |

### TypeScript Ambient Declarations
`declare` tells the compiler "this exists at run time, trust me":
```ts
declare const VERSION: string;                  // injected by a bundler
declare function track(event: string): void;    // from a script tag
declare module "*.svg" {                        // non-code imports
  const url: string;
  export default url;
}
```
`import logo from "./logo.svg"` now type-checks.

> ⚠️ **Warning:** A wrong ambient declaration is a **lie**. The compiler trusts it, and it crashes at run time.

> ⚠️ **Warning:** Include your `.d.ts` files in `tsconfig.json` (`include`), or the compiler won't see them.

> 🏆 **Golden Rule:** **Merge interfaces and augment modules to extend types.** Prefer ES modules over namespaces in new code.





## 🧬 17. JavaScript Prototypes

This topic is **plain JavaScript**. TypeScript types it, but doesn't change how it works. Classes (topics 9 and 10) are built on top of it.

### Introduction to Prototypes
Every object has a hidden link, `[[Prototype]]`, to **another object**. If a property isn't found, JavaScript **looks on the linked object**.

### Prototype Objects
```js
const animal = { eats: true };
const rabbit = Object.create(animal);   // rabbit's prototype is animal
rabbit.jumps = true;

rabbit.jumps;   // true  (own property)
rabbit.eats;    // true  (found on the prototype)
```

### Prototype Chain
```
rabbit → animal → Object.prototype → null
```
```js
rabbit.toString();                                   // found on Object.prototype
Object.getPrototypeOf(Object.getPrototypeOf(rabbit)) === Object.prototype;   // true
Object.hasOwn(rabbit, "eats");                       // false (inherited)
```
Writing creates an **own** property and **shadows** the inherited one:
```js
rabbit.eats = false;     // rabbit gets its own "eats"; animal.eats stays true
```

### `__proto__` Property
```js
rabbit.__proto__ === animal;      // true
const child = { __proto__: animal };    // valid in an object literal
```
It's a getter and setter on `Object.prototype`. Prefer `Object.getPrototypeOf` and `Object.create` in real code.

### `prototype` Property
Only **functions** have `.prototype`. It becomes the `[[Prototype]]` of objects created with `new`:
```js
function Dog(name) { this.name = name; }
const d = new Dog("Rex");

Dog.prototype.constructor === Dog;            // true
Object.getPrototypeOf(d) === Dog.prototype;   // true
```
| | `__proto__` | `prototype` |
|---|---|---|
| Found on | **Any object** | **Functions** (not arrows) |
| Means | "My parent" | "What my instances will inherit from" |

### Constructor Functions
```js
function Dog(name) { this.name = name; }
const d = new Dog("Rex");
```
`new` does four things: creates an object, links its prototype, runs the function with `this` as that object, and returns it. Without `new`:
```js
Dog("Rex");   // TypeError: Cannot set properties of undefined (setting 'name')   (strict mode and modules)
```

### Prototypal Inheritance
```js
function Animal(name) { this.name = name; }
Animal.prototype.speak = function () { return this.name + " makes a sound"; };

function Dog(name) { Animal.call(this, name); }          // run the parent constructor
Dog.prototype = Object.create(Animal.prototype);          // link the chains
Dog.prototype.constructor = Dog;                          // repair the constructor
Dog.prototype.bark = function () { return "Woof"; };

const d = new Dog("Rex");
d.speak();             // "Rex makes a sound"
d instanceof Animal;   // true
```

### Prototype-Based Methods
```js
function A() { this.hi = function () {}; }       // one new function per instance
function B() {}
B.prototype.hi = function () {};                  // one shared function

new A().hi === new A().hi;   // false
new B().hi === new B().hi;   // true
```
Methods on the prototype **save memory**, and classes do this for you.

### Object Creation with `Object.create()`
```js
const proto = { greet() { return "hi " + this.name; } };
const o = Object.create(proto, { name: { value: "Sam", enumerable: true } });
o.greet();                    // "hi Sam"

const dict = Object.create(null);   // no prototype, a clean dictionary
```

### `Object.getPrototypeOf()`
```js
Object.getPrototypeOf(rabbit) === animal;    // true
animal.isPrototypeOf(rabbit);                 // true
rabbit instanceof Object;                     // true (walks the chain)
```

### `Object.setPrototypeOf()`
```js
Object.setPrototypeOf(rabbit, { eats: false });
```
Changes the link **after creation**. It's slow and de-optimizes engines, so prefer `Object.create` at creation time.

### Classes vs Prototypes
```js
class Dog {
  constructor(name) { this.name = name; }
  bark() { return "Woof"; }
}
typeof Dog;                                         // "function"
Object.getPrototypeOf(Dog.prototype) === Object.prototype;   // true
Dog("Rex");   // TypeError: Class constructor Dog cannot be invoked without 'new'
```
A `class` is **syntax sugar** over constructor functions and prototypes.
| | Class | Constructor function |
|---|---|---|
| Needs `new` | ✅ (enforced) | By convention |
| Methods enumerable | ❌ | ✅ |
| Strict mode | Always | Optional |
| Hoisted | ❌ (temporal dead zone) | ✅ |
| `extends` and `super` | ✅ | Manual |

### Prototype Inheritance vs Classical Inheritance
| | Classical (Java, C#) | JavaScript prototypes |
|---|---|---|
| Blueprint | A class copies into objects | Objects **link to** other objects |
| Changes to the parent | Fixed at compile time | **Live**: children see them |
| Multiple inheritance | Usually not | Mixins and chains |
| Structure | Class hierarchy | Chain of objects |

> ⚠️ **Warning:** Never change `Object.prototype` or built-in prototypes. It affects **every** object, and `for...in` loops see the additions.

> ⚠️ **Warning:** Properties found through `for...in` include **inherited** enumerable ones. Use `Object.keys` or `Object.hasOwn`.

> 🏆 **Golden Rule:** **JavaScript objects inherit from other objects.** Write classes in everyday code, and understand prototypes to debug them.





## 🎀 18. Decorators

### Introduction to Decorators
A **decorator** is a function you attach with `@name` to a **class or a class member**. It can **observe or replace** what it's attached to, so you can add behavior (logging, validation, caching) **without rewriting the code**.
```ts
class Greeter {
  @logged
  greet(who: string) { return `Hi ${who}`; }
}
```

### What Are Decorators?
A decorator is just a function that receives the thing being decorated plus a **context** object, and optionally returns a **replacement**.
| It can | Example |
|---|---|
| **Wrap** a method | Log every call |
| **Replace** a class | Return a subclass with extras |
| **Record** information | Remember which fields are required |
| **Run setup** per instance | Bind `this` |

> Analogy: **gift wrap**. The gift (your method) is unchanged inside, but the wrapping adds something around it.

### Decorator Syntax (`@`)
```ts
@sealed                        // class decorator
class Account {
  @readonlyField name = "x";   // field decorator
  @logged deposit() {}         // method decorator
  @clamp(0, 10) accessor level = 5;   // factory call on an auto-accessor
}
```
| Form | Meaning |
|---|---|
| `@name` | Use the function `name` as the decorator |
| `@name(args)` | Call `name(args)` first, and use what it returns (a **factory**) |
| `@a @b` or on separate lines | Stack several decorators |

Decorators go **before** the declaration, and for exported classes, before `export` (`@sealed export class A {}`).

### Legacy Decorators
The **older** design (TypeScript's original, based on an early proposal).
```json
{ "compilerOptions": { "experimentalDecorators": true, "emitDecoratorMetadata": true } }
```
```ts
// Legacy method decorator: (target, key, descriptor)
function logged(target: Object, key: string | symbol, descriptor: PropertyDescriptor) {
  const original = descriptor.value;
  descriptor.value = function (...args: any[]) {
    console.log(`Calling ${String(key)}`);
    return original.apply(this, args);
  };
}
```
It supports **parameter decorators** and `emitDecoratorMetadata` (with the `reflect-metadata` package). Many older libraries need it.

### Standard Decorators
The **ECMAScript** design, supported by TypeScript 5.0 and later with **no flag**. Every decorator is `(value, context)`:
```ts
function logged(value: Function, context: ClassMethodDecoratorContext) { /* ... */ }
```
| | Legacy | Standard |
|---|---|---|
| Enable with | `experimentalDecorators` | Nothing (leave the flag off) |
| Signature | `(target, key, descriptor)` | `(value, context)` |
| Parameter decorators | ✅ | ❌ |
| `emitDecoratorMetadata` | ✅ | ❌ (use `context.metadata`) |
| Field decorators | Observe only | Can change the **initial value** |
| `accessor` keyword | ❌ | ✅ |

`context` tells you `kind` (`"class"`, `"method"`, `"field"`, `"getter"`, `"setter"`, `"accessor"`), `name`, `static`, `private`, and gives `addInitializer` and `metadata`.

### Class Decorators
```ts
function sealed(value: Function, context: ClassDecoratorContext) {
  Object.seal(value);
  Object.seal(value.prototype);
}

@sealed
class Bug {}
```
A class decorator may **return a replacement class**:
```ts
function withId<T extends new (...args: any[]) => object>(Base: T, _ctx: ClassDecoratorContext) {
  return class extends Base { id = crypto.randomUUID(); };
}
@withId
class User {}
new User().id;   // Error: Property 'id' does not exist on type 'User'. (works at run time)
```
> ⚠️ Decorators change the **run-time** class but **not the type** TypeScript sees.

### Method Decorators
```ts
function logged<This, Args extends any[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>
) {
  const name = String(context.name);
  return function (this: This, ...args: Args): Return {
    console.log(`Calling ${name}`);
    const result = target.call(this, ...args);
    console.log(`Finished ${name}`);
    return result;
  };
}

class Greeter {
  @logged greet(who: string) { return `Hi ${who}`; }
}
new Greeter().greet("Sam");
```
**Output:**
```
Calling greet
Finished greet
```
The generics keep the method's parameter and return types intact.

**Fix a lost `this` (topic 9) with `addInitializer`:**
```ts
function bound(_: unknown, context: ClassMethodDecoratorContext) {
  const name = context.name;
  context.addInitializer(function (this: any) {
    this[name] = this[name].bind(this);       // runs once per instance
  });
}
class Btn { label = "OK"; @bound click() { return this.label; } }
const { click } = new Btn();
click();   // "OK" (this survived being detached)
```

### Property Decorators
In standard decorators, a **field** decorator can return an **initializer** that changes the starting value:
```ts
function upper(_: undefined, context: ClassFieldDecoratorContext) {
  return function (this: unknown, initial: string) { return initial.toUpperCase(); };
}
class User { @upper name = "sam"; }
new User().name;       // "SAM"
```
> ⚠️ It sees **only the initial value**. Later assignments (`user.name = "x"`) aren't intercepted. Use an accessor for that.

### Accessor Decorators
They apply to **getters, setters, or auto-accessors** (`accessor` creates a hidden field with a getter and setter):
```ts
function clamp(min: number, max: number) {
  return function <This>(
    target: ClassAccessorDecoratorTarget<This, number>,
    _context: ClassAccessorDecoratorContext<This, number>
  ): ClassAccessorDecoratorResult<This, number> {
    return {
      set(this: This, value: number) {
        target.set.call(this, Math.min(max, Math.max(min, value)));
      },
    };
  };
}

class Volume { @clamp(0, 10) accessor level = 5; }
const v = new Volume();
v.level = 99;
v.level;        // 10
```
Plain `get x()` and `set x(v)` members can be decorated too, with `ClassGetterDecoratorContext` and `ClassSetterDecoratorContext`. You can't put decorators on **both** halves of one accessor pair.

### Parameter Decorators
**Legacy only.** Standard decorators have **no** parameter decorators.
```ts
// legacy: needs "experimentalDecorators": true
function Inject(token: string) {
  return function (target: Object, key: string | symbol | undefined, index: number) {
    console.log(`Inject ${token} at parameter ${index}`);
  };
}
class Service { constructor(@Inject("DB") private db: unknown) {} }
```
In standard mode, the same code errors (for example, "Decorators are not valid here"). **Alternatives:** decorate the class or method and describe the parameters there, or register dependencies explicitly.

### Decorator Factories
A function that **returns** a decorator, so it can take arguments:
```ts
function log(level: string) {
  return function <This, Args extends any[], Return>(
    target: (this: This, ...args: Args) => Return,
    context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>
  ) {
    return function (this: This, ...args: Args): Return {
      console.log(`[${level}] ${String(context.name)}(${args.join(", ")})`);
      return target.call(this, ...args);
    };
  };
}
class Calc { @log("INFO") add(a: number, b: number) { return a + b; } }
new Calc().add(2, 3);
```
**Output:**
```
[INFO] add(2, 3)
```
(`add` returns `5`.)

### Multiple Decorators
```ts
function tag(name: string) {
  console.log(`evaluate ${name}`);
  return function (target: Function, context: ClassMethodDecoratorContext) {
    console.log(`apply ${name}`);
  };
}
class A {
  @tag("first")
  @tag("second")
  m() {}
}
```
**Output (when the class is defined):**
```
evaluate first
evaluate second
apply second
apply first
```
Factories are **evaluated top to bottom**, then the decorators are **applied bottom to top**, like `first(second(m))`.

### Decorator Execution Order
```ts
function t(name: string) {
  console.log(`evaluate ${name}`);
  return (_value: any, _context: any) => { console.log(`apply ${name}`); };
}
@t("class")
class B {
  @t("method") m() {}
}
```
**Output (standard decorators):**
```
evaluate class
evaluate method
apply method
apply class
```
| Rule | Detail |
|---|---|
| Decorator **expressions** are evaluated | In **document order**, top to bottom |
| **Member** decorators are applied | Before the class decorator |
| The **class** decorator is applied | **Last** |
| Stacked decorators on one target | **Bottom to top** |
| A **field** initializer returned by a decorator | Runs **per instance**, when `new` is called |
Legacy decorators order things differently (parameter decorators, then member decorators, then the class), so run a trace like this in **your** mode rather than assuming.

### Decorators with Classes
They work on classes and their members only (not on standalone functions or object literals). One class can mix them all:
```ts
@sealed
class Account {
  @upper owner = "sam";
  @clamp(0, 100) accessor discount = 10;
  @logged deposit(n: number) { return n; }
}
```
Decorators also work on `static` members and `#private` members (`context.static` and `context.private` tell you which).

### Decorators with Metadata
**Standard** decorators share a `context.metadata` object, which becomes `Class[Symbol.metadata]` (TypeScript 5.2 and later). It needs a `Symbol.metadata` polyfill in runtimes that lack it:
```ts
(Symbol as any).metadata ??= Symbol("Symbol.metadata");

function required(_: undefined, context: ClassFieldDecoratorContext) {
  const list = (context.metadata.required ??= []) as string[];
  list.push(String(context.name));
}

class Form {
  @required email = "";
  @required name = "";
}
console.log(Form[Symbol.metadata]?.required);
```
**Output:**
```
[ 'email', 'name' ]
```
Legacy metadata used `reflect-metadata` and `emitDecoratorMetadata` (automatic `design:type` info). **Standard decorators don't provide that**, so you record what you need yourself, as above.

### Practical Applications of Decorators
| Use | Decorator idea |
|---|---|
| **Logging and timing** | `@logged`, `@timed` |
| **Caching** | `@memoize` |
| **Validation** | `@required`, `@min(1)` (using metadata) |
| **Permissions** | `@requiresRole("admin")` |
| **Binding `this`** | `@bound` |
| **Deprecation warnings** | `@deprecated("use y")` |
| **Frameworks** | Routes, entities, components, dependency injection (check which mode they need) |

**A memoizing example:**
```ts
function memoize<This, Arg, Return>(
  target: (this: This, arg: Arg) => Return,
  _context: ClassMethodDecoratorContext<This, (this: This, arg: Arg) => Return>
) {
  const cache = new Map<Arg, Return>();
  return function (this: This, arg: Arg): Return {
    if (!cache.has(arg)) cache.set(arg, target.call(this, arg));
    return cache.get(arg)!;
  };
}

class Calc { @memoize square(n: number) { console.log("computing"); return n * n; } }
const c = new Calc();
console.log(c.square(4), c.square(4));
```
**Output:**
```
computing
16 16
```
It computed **once** and reused the answer.

> ⚠️ **Warning:** The `cache` above lives **per decorated method, not per instance**, so every `Calc` object shares it. Create per-instance state with `addInitializer` when that matters.

> ⚠️ **Warning:** Decorators can hide behavior. Keep them small, and name them clearly so readers know what they change.

> ⚠️ **Warning:** **Don't mix modes.** Code written for legacy decorators won't compile or behave the same under standard ones. Pick one per project, based on your framework.

> 🏆 **Golden Rule:** **A decorator is a function that wraps or records.** Use standard decorators in new code, use factories for options, and remember the type you see doesn't change.





