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