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