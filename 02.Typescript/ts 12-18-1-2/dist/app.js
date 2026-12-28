// // start from Decorater stage 3-
// // end
// // the basic Decorater method
// function methodLogger(originalMethod: any, context: any) {
//   const methodName = context.name;
//   if (context.private) {
//     throw new Error("Cannot Decorate Private property ");
//   }
//   context.addInitializer(function (this: any) {
//     this[methodName] = this[methodName].bind(this);
//   });
define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    //   function replaceMethod(this: any, ...args: any[]) {
    //     console.log("Invocation started");
    //     //'this' parameter was not normal parameter
    //     const result = originalMethod.call(this, ...args);
    //     console.log("Invocation ended");
    //   }
    //   return replaceMethod;
    // }
    // class Person {
    //   constructor(public name: string) {}
    //   @methodLogger
    //   greet(greeting: string, lastName: string) {
    //     console.log(`${greeting},${lastName} ${this.name}`);
    //   }
    //   // -you can add multiple parameter in the greet methods-
    //   // can help '...args' parameter
    // }
    // const user: Person = new Person("suleiman");
    // user.greet("Aselamu aleykum", "bro");
    // // can not do this b/c the decorater lose there replacement
    // const greet = user.greet;
    // greet("Hi", "ih");
    // // Create a separet decorater and Introduction to decorator Factories
    // function methodLogger(logPrefix: string) {
    //   return function (originalMethod: any, _context: any) {
    //     return function (this: any, ...args: any[]) {
    //       console.log(`${logPrefix} Invocation started`);
    //       //'this' parameter was not normal parameter
    //       const result = originalMethod.call(this, ...args);
    //       console.log(`${logPrefix} Invocation ended`);
    //     };
    //   };
    // }
    // // add this '_' sign to unused parameter variable
    // function bound(_target: any, context: any) {
    //   const methodName = context.name;
    //   if (context.private) {
    //     throw new Error("Cannot Decorate Private property ");
    //   }
    //   context.addInitializer(function (this: any) {
    //     this[methodName] = this[methodName].bind(this);
    //   });
    // }
    // class Person {
    //   constructor(public name: string) {}
    //   @bound
    //   @methodLogger("LOG: ")
    //   greet(greeting: string, lastName: string) {
    //     console.log(`${greeting},${lastName} ${this.name}`);
    //   }
    //   // -you can add multiple parameter in the greet methods-
    //   // can help '...args' parameter
    // }
    // // Strictly Typing Decorators
    // function methodLogger<This, Args extends any[], Return>(logPrefix: string) {
    //   return function (
    //     originalMethod: (this: This, ...args: Args) => Return,
    //     _context: ClassMethodDecoratorContext<
    //       This,
    //       (this: This, ...args: Args) => Return
    //     >
    //   ) {
    //     return function (this: This, ...args: Args) {
    //       console.log(`${logPrefix} Invocation started`);
    //       const result = originalMethod.call(this, ...args);
    //       console.log(`${logPrefix} Invocation ended`);
    //     };
    //   };
    // }
    // function bound(_target: Function, context: ClassMethodDecoratorContext) {
    //   const methodName = String(context.name);
    //   if (context.private) {
    //     throw new Error("Cannot Decorate Private property ");
    //   }
    //   context.addInitializer(function (this: any) {
    //     this[methodName] = this[methodName].bind(this);
    //   });
    // }
    // class Person {
    //   constructor(public name: string) {}
    //   @bound
    //   @methodLogger<Person, [string, string], void>("LOG: ")
    //   greet(greeting: string, lastName: string): void {
    //     console.log(`${greeting},${lastName} ${this.name}`);
    //   }
    // }
    // const user: Person = new Person("suleiman");
    // user.greet("Aselamu aleykum", "bro");
    // // Understanding Field Decorater
    // function addDefaultPost<This, Value extends Post[]>(
    //   target: undefined,
    //   context: ClassFieldDecoratorContext
    // ) {
    //   return function (initialValue: Value) {
    //     initialValue.push({
    //       title: "Default Title",
    //       content: "Default Content",
    //     });
    //     return initialValue;
    //   };
    // }
    // type Post = {
    //   title: string;
    //   content: string;
    // };
    // class Author {
    //   @(addDefaultPost<Author, Post[]>)
    //   public posts: Post[] = [];
    //   constructor(public name: string) {}
    //   greet(greeting: string): void {
    //     console.log(`${greeting}, ${this.name}`);
    //   }
    // }
    // const author = new Author("Suleyman");
    // console.log(author.posts);
    // author.greet("Hello");
    // // simple Examples about Decorator
    // function LoggerDecorator(logMsg: string) {
    //   console.log("LOGGER DECORATOR FACTORY");
    //   console.log(logMsg);
    //   function Logger(target: Function) {
    //     console.log("LOGGER DECORATOR CALLED");
    //     //console.log(target);
    //   }
    //   return Logger;
    // }
    // function Template(template: string, elementId: string) {
    //   console.log("TEMPLATE DECORATOR FACTORY");
    //   return function (target: any) {
    //     console.log("TEMPLATE DECORATOR CALLED");
    //     const u = new target();
    //     const container = document.getElementById(elementId);
    //     if (container) {
    //       container.innerHTML = template;
    //       const h2 = container.querySelector("h2");
    //       if (h2) {
    //         h2.textContent = "Hello Mr. " + u.name;
    //       }
    //     }
    //   };
    // }
    // @LoggerDecorator("This is custom Logger...")
    // @Template("<h2>Dynamic Header</h2>", "co")
    // class User {
    //   name: string = "John";
    //   age: number = 28;
    //   constructor() {
    //     console.log("User class constructor called...");
    //   }
    // }
    // const u = new User();
    // // Class Decorators
    // function addGreetMethod<T extends new (...args: any[]) => any>(
    //   target: T,
    //   context: ClassDecoratorContext
    // ) {
    //   return class extends target {
    //     constructor(...args: any[]) {
    //       super(...args);
    //       this.greet = (greeting: string) => {
    //         console.log(`${greeting}, ${this.name}! Have a greet Day.`);
    //       };
    //     }
    //   };
    // }
    // class Greetable {
    //   constructor(public name: string) {}
    //   greet: (greeting: string) => void = () => {};
    // }
    // @addGreetMethod
    // class Author extends Greetable {
    //   constructor(public name: string) {
    //     super(name);
    //   }
    // }
    // const author = new Author("hamza");
    // author.greet("hello");
    // // Decorators For Accessors and Mutators and
    // // Enhancing Accessor Decorators
    // function getter<This, Value>(
    //   target: Function,
    //   context: ClassGetterDecoratorContext<This, Value>
    // ) {
    //   return function (this: This) {
    //     const result = target.call(this);
    //     if (result > 18) {
    //       console.log("Person is an Adult");
    //     }
    //     return result;
    //   };
    // }
    // function setter<This, Value, Return>(
    //   target: (arg: Value) => Return,
    //   context: ClassSetterDecoratorContext<This, Value>
    // ) {
    //   return function (this: This, arg: Value) {
    //     console.log(`Setting the age to ${arg}`);
    //     return target.call(this, arg);
    //   };
    // }
    // class Person {
    //   constructor(public name: string, private _age: number = 20) {}
    //   greet() {
    //     console.log(`Hello ${this.name}`);
    //   }
    //   @getter
    //   public get age() {
    //     return this._age;
    //   }
    //   @setter
    //   public set age(value) {
    //     this._age = value;
    //   }
    // }
    // const person = new Person("Hamza");
    // // person.age = 30;
    // console.log(person.age);
    // // turn it to true the
    // // "experimentalDecorators": true,
    // // "emitDecoratorMetadata": true,
    // // for stage 2
    // // introduction to decorator factories,
    // // Adding to prototype and adding function to prototype
    // // using same decorater with multiple classes
    // enum Manufacturers {
    //   boeing = "boeing",
    //   airbus = "airbus",
    // }
    // // interface for prototype
    // interface AirPlaneInterface {
    //   _airplaneModel: string;
    //   prototype?: any;
    //   origin?: string;
    //   manufacturer?: string;
    //   type?: string;
    //   // adding function to prototype
    //   airbusMethod?: () => void;
    //   boeingMethod?: () => void;
    // }
    // function AircraftManufacturer(manufacturer: Manufacturers) {
    //   return (target: Function) => {
    //     if (manufacturer === Manufacturers.airbus) {
    //       target.prototype.origin = "Alembank";
    //       target.prototype.manufacturer = Manufacturers.airbus;
    //       target.prototype.type = "Jet";
    //       target.prototype.airbusMethod = () => {
    //         console.log("Airbus Method");
    //       };
    //     } else {
    //       // you can name any thisng in origin position
    //       target.prototype.origin = "Bethel";
    //       target.prototype.manufacturer = Manufacturers.boeing;
    //       target.prototype.type = "Helicopter";
    //       target.prototype.boeingMethod = () => {
    //         console.log("Boeing Method");
    //       };
    //     }
    //   };
    // }
    // // AirPlane class
    // @AircraftManufacturer(Manufacturers.airbus)
    // class AirPlane implements AirPlaneInterface {
    //   constructor(public _airplaneModel: string, private pilot: string) {
    //     console.log("AirPalne Class Instantiated");
    //   }
    //   public pilotName() {
    //     console.log(this.pilot);
    //   }
    //   public get aircraftModel() {
    //     return this._airplaneModel;
    //   }
    // }
    // const airPlane: AirPlaneInterface = new AirPlane("Airbud- A300", "Hamza");
    // console.log(airPlane);
    // // using same decorater with multiple classes
    // // Helicopter class
    // @AircraftManufacturer(Manufacturers.boeing)
    // class Helicopter implements AirPlaneInterface {
    //   constructor(public _airplaneModel: string, private pilot: string) {
    //     // console.log("AirPalne Class Instantiated");
    //   }
    //   public pilotName() {
    //     console.log(this.pilot);
    //   }
    //   public get aircraftModel() {
    //     return this._airplaneModel;
    //   }
    // }
    // const helicopter: AirPlaneInterface = new Helicopter("BC400", "Muhammed");
    // console.log(helicopter);
    // airPlane.airbusMethod  ? airPlane.airbusMethod()
    //   : console.log("Method Does not Exist");
    // //Method Decorater and Method Decorater
    // enum Manufacturers {
    //   boeing = "boeing",
    //   airbus = "airbus",
    // }
    // interface AirPlaneInterface {
    //   _airplaneModel: string;
    //   pilotName: () => void;
    //   prototype?: any;
    //   origin?: string;
    //   manufacturer?: string;
    //   type?: string;
    //   airbusMethod?: () => void;
    //   boeingMethod?: () => void;
    // }
    // function MethodDecorator(
    //   classPrototype: object,
    //   methodName: string,
    //   descriptor: PropertyDescriptor
    // ) {
    //   console.log(classPrototype);
    //   console.log(methodName);
    //   console.log(descriptor);
    //   // descriptor.writable = false;
    // }
    // // AirPlane class
    // class AirPlane implements AirPlaneInterface {
    //   constructor(public _airplaneModel: string, private pilot: string) {}
    //   @MethodDecorator
    //   public pilotName() {
    //     console.log(this.pilot);
    //   }
    //   public get aircraftModel() {
    //     return this._airplaneModel;
    //   }
    // }
    // const airPlane: AirPlaneInterface = new AirPlane("Airbud- A300", "Hamza");
    // // static method decorater and
    // function StaticmethodDecorator(
    //   constructor: object,
    //   methodName: string,
    //   descriptor: PropertyDescriptor
    // ) {
    //   console.log(constructor);
    //   console.log(methodName);
    //   console.log(descriptor);
    // }
    // class AirPlane {
    //   constructor(public _airplaneModel: string, private pilot: string) {}
    //   // adding static method decorator
    //   @StaticmethodDecorator
    //   public static seatcount() {
    //     console.log("150 seats");
    //   }
    //   public get aircraftModel() {
    //     return this._airplaneModel;
    //   }
    // }
    // // decorator for methos parameter
    // function parameterdecorater(
    //   prototype: object,
    //   methodName: string,
    //   index: number
    // ) {
    //   console.log(prototype);
    //   console.log(methodName);
    //   console.log(index);
    // }
    // class AirPlane {
    //   constructor(public _airplaneModel: string) {}
    //   public pilotName(name: string, @parameterdecorater lastName: string) {
    //     console.log(name);
    //   }
    //   public get aircraftModel() {
    //     return this._airplaneModel;
    //   }
    // }
    // // Decorator for Class properties and accessors
    // function PropertyDecorator(classPrototype: object, prototypeName: string) {
    //   console.log(classPrototype);
    //   console.log(prototypeName);
    // }
    // function AccessorsDecorater(
    //   classPrototype: object,
    //   accessorName: string,
    //   PropertyDescriptor: PropertyDescriptor
    // ) {
    //   console.log(classPrototype);
    //   console.log(accessorName);
    //   console.log(PropertyDescriptor);
    // }
    // class AirPlane {
    //   @PropertyDecorator
    //   public _aircraftModel: string;
    //   constructor(aircraftModel: string) {
    //     this._aircraftModel = aircraftModel;
    //   }
    //   public static seatCount(): void {
    //     console.log("150 Seats");
    //   }
    //   public pilotName(name: string, lastNAme: string) {
    //     console.log(name);
    //   }
    //   @AccessorsDecorater
    //   public get aircraftModel() {
    //     return this._aircraftModel;
    //   }
    // }
    // // Multiple Decorator and returning values from class decorator
    // interface MapLocation {
    //   lat: number;
    //   long: number;
    // }
    // function AddLocation(lat: number, long: number) {
    //   return <T extends { new (...args: any[]): {} }>(classConstructor: T) => {
    //     return class extends classConstructor {
    //       public mapLocation: MapLocation;
    //       constructor(...args: any[]) {
    //         super(...args);
    //         this.mapLocation = { lat, long };
    //       }
    //     };
    //   };
    // }
    // @AddLocation(1.234, 1.876)
    // class Person {
    //   constructor(public name: string, public age: number) {}
    // }
    // const person: Person = new Person("John", 32);
    // console.log(person);
    // // class-14
    // // Advanced typescript concepts
    // // sub type and super type
    // type Person = {
    //   name: string;
    //   age: number;
    // };
    // type Employee = Person & {
    //   employeeId: number;
    //   department: string;
    // };
    // type Student = Person & {
    //   studId: number;
    //   major: string;
    // };
    // function greet(person: Person): string {
    //   return `Hello ${person.name}! You are ${person.age}`;
    // }
    // const employee: Employee = {
    //   name: "Hamza2",
    //   age: 20,
    //   employeeId: 232,
    //   department: "Engineering",
    // };
    // const Student: Student = {
    //   name: "Hamza",
    //   age: 20,
    //   studId: 302,
    //   major: "Computer",
    // };
    // console.log(greet(Student));
    // console.log(greet(employee));
    // // type soundness
    // let value: unknown = "string";
    // let str: number = value as number;
    // type User = {
    //   name: string;
    //   age: number;
    // };
    // const user = { name: "Hamza", age: 30, isAdmin: true };
    // const newUser: User = user;
    // function printUser(user: User) {
    //   console.log(user);
    // }
    // printUser(newUser);
    // // printUser({ name: "Hamza", age: 30, isAdmin: true });
    // type Animal = {
    //   name: string;
    // };
    // type Dog = Animal & {
    //   breed: string;
    // };
    // let handleAnimal = (animal: Animal) => {
    //   console.log(`Handling ${animal.name}`);
    // };
    // let handleDog: (dog: Dog) => void = handleAnimal;
    // handleDog({ name: "Buddy", breed: "Labrador" });
    // // function logNumbers(...numbers: number[]) {
    // //   console.log(numbers);
    // // }
    // // logNumbers();
    // function runfunction(fun: () => void) {
    //   fun();
    // }
    // const getPI = () => 3.14;
    // runfunction(getPI);
    // // Nominal and structural type system
    // // structural type
    // interface Ball {
    //   diameter: number;
    // }
    // let ball: Ball = {
    //   diameter: 10,
    // };
    // interface Tube {
    //   diameter: number;
    //   length: number;
    // }
    // let tube: Tube = {
    //   diameter: 20,
    //   length: 3,
    // };
    // // ball = tube; //correct
    // // tube = ball; //incorrect
    // // Nominal type
    // type validated = string & { __brand: "Valid" };
    // const validateUserInput = (input: string): validated => {
    //   const simpleValidatedInpute = input.trim();
    //   return simpleValidatedInpute as validated;
    // };
    // const printName = (name: validated) => {
    //   console.log(name);
    // };
    // printName(validateUserInput("s"));
    // printName("name2"); // Error! Types are incompatible
    // // example
    // type USD = number & { __brand: "USD" };
    // type EUR = number & { __brand: "EUR" };
    // let priceUSD: USD = 100 as USD;
    // let priceEUR: EUR = 200 as EUR;
    // priceUSD = priceEUR; // Error! Types are incompatible
    // // type widening and narrowing
    // // type widening
    // const welcomeString = "Hello There";
    // let replyString = "hey"; //data type is string b/c of widening
    // // in type widening specific to general
    // let unionString: string | undefined;
    // // type narrowing
    // if (unionString) {
    //   unionString.length;
    // }
    // // in type narrowing general to specific
    // // Totality
    // // is a function that handle every input values
    // function getLength(value: string | number): number {
    //   if (typeof value === "string") {
    //     return value.length;
    //   } else {
    //     return value.toString().length;
    //   }
    // }
    // // Discriminated Unions and Exhaustiveness Checking
    // // Discriminated Unions
    // type Circle = {
    //   kind: "circle";
    //   radius: number;
    // };
    // type Square = {
    //   kind: "square";
    //   side: number;
    // };
    // type Rectangle = {
    //   kind: "rectangle";
    //   length: number;
    //   breadth: number;
    // };
    // type Shape = Circle | Square | Rectangle;
    // function getArea(shape: Shape): number {
    //   switch (shape.kind) {
    //     case "circle":
    //       return Math.PI * shape.radius ** 2;
    //     case "square":
    //       return shape.side ** 2;
    //     case "rectangle":
    //       return shape.length * shape.breadth;
    //     default:
    //       // exhaustiveCheck
    //       const _exhaustiveCheck: never = shape;
    //       throw new Error("Unhandled shape type");
    //   }
    // }
    // // 15 Built in utility Type
    // // Awaited Type
    // const promise: Promise<number> = new Promise((res, rej) => {
    //   setTimeout(() => {
    //     res(1);
    //   }, 1000);
    // });
    // type AwaitedType = Awaited<typeof promise>;
    // // single Promise
    // type AwaitedTypetwo = Awaited<Promise<string>>;
    // // Nested Promises
    // type B = Awaited<Promise<Promise<string>>>;
    // // Not a Promise
    // type C = Awaited<boolean>;
    // // Record Keys,Type
    // type Role = "author" | "editor" | "researcher";
    // interface User {
    //   name: string;
    //   email: string;
    //   age: number;
    // }
    // interface Article {
    //   title: string;
    //   content: string;
    //   contributors: Record<Role, User>;
    // }
    // const article: Article = {
    //   title: "qwertyuiokljhgfcascxvbnm,khfsdewqefsdghkjbnvcdrgthyj",
    //   content: "qwertyuiokljhgfcascxvbnm,khfsdewqefsdghkjbnvcdrgthyj",
    //   contributors: {
    //     author: { name: "name1", email: "name1@gmail.com", age: 37 },
    //     editor: { name: "name2", email: "name2@gmail.com", age: 30 },
    //     researcher: { name: "name2", email: "name2@gmail.com", age: 32 },
    //   },
    // };
    // // PickType
    // interface Person {
    //   name: string;
    //   age: number;
    //   address: string;
    // }
    // type NameAndAge = Pick<Person, "name" | "age">;
    // const person: NameAndAge = {
    //   name: "name1",
    //   age: 30,
    // };
    // // OmitType
    // interface User {
    //   name: string;
    //   age: number;
    //   email: string;
    //   password: string;
    // }
    // type LimitedUser = Omit<User, "password" | "age">;
    // // PartialType
    // interface User {
    //   name: string;
    //   email: string;
    //   password: string;
    // }
    // function updateUser(user: User, update: Partial<User>): User {
    //   return { ...user, ...update };
    // }
    // const user: User = {
    //   name: "username",
    //   email: "user@gmail.com",
    //   password: "password",
    // };
    // const update = updateUser(user, { email: "update@gmail.com" });
    // console.log(update);
    // // RequiredType
    // interface User {
    //   name?: string;
    //   age?: number;
    //   email?: string;
    //   password?: string;
    // }
    // type RegisterUser = Required<Pick<User, "email" | "password">>;
    // // Readonly type
    // interface User {
    //   name: string;
    //   age: number;
    // }
    // const user: Readonly<User> = {
    //   name: "name",
    //   age: 30,
    // };
    // user.name = "some"; //can not change b/c of Readonly
    // // string manipulation Type
    // type City = "new York" | "London" | "tokyo";
    // type UppercaseCity = Uppercase<City>;
    // type LowercaseCity = Lowercase<City>;
    // type CapitalizeCity = Capitalize<City>;
    // type UncapitalizeCity = Uncapitalize<City>;
    // // Satisfies Operator (TS Version 5 feature)
    // type Properties = "red" | "green" | "blue";
    // type RGB = [red: number, green: number, blue: number];
    // const color = {
    //   red: [255, 0, 0],
    //   green: "#00ff00",
    //   blue: [255, 25, 0],
    // } satisfies Record<Properties, RGB | string>;
    // const redComponent = color.red[1];
    // const greeValue = color.green.toUpperCase();
    // // 16 creating types from types
    // // Generic interfaces
    // interface Box<Type> {
    //   content: Type;
    //   age: number;
    // }
    // const stringBox: Box<string> = { content: "Typesript", age: 3 };
    // const numberBox: Box<number> = { content: 200, age: 3 };
    // interface LengthWise {
    //   length: number;
    // }
    // function logLength<T extends LengthWise>(arg: T): void {
    //   console.log(arg.length);
    // }
    // logLength("Hello"); //5
    // logLength({ length: 140, value: 50, body: 78 }); //140
    // // keyof Operator
    // type User = {
    //   id: number;
    //   name: string;
    //   age: number;
    // };
    // type UserKeys = keyof User;
    // let key: UserKeys;
    // key = "id";
    // key = "name";
    // key = "age";
    // function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
    //   return obj[key];
    // }
    // const user: User = { id: 8, name: "Name", age: 8 };
    // console.log(getProperty(user, "name"));
    // // typeof Operator
    // const user = {
    //   id: 1,
    //   name: "Name",
    //   age: 30,
    // };
    // type UserType = typeof user;
    // const newUser: UserType = {
    //   id: 1,
    //   name: "Name2",
    //   age: 20,
    // };
    // function getUser() {
    //   return {
    //     id: 1,
    //     name: "name3",
    //     age: 40,
    //   };
    // }
    // type ReturUserType = ReturnType<typeof getUser>;
    // // Indexed Access Type
    // type User = {
    //   id: number;
    //   name: string;
    //   age: number;
    // };
    // type UserNameType = User["name"];
    // type UserIDType = User["id"];
    // function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
    //   return obj[key];
    // }
    // const userData: User = { id: 12, name: "Name3", age: 23 };
    // const userName: User["name"] = getProperty(userData, "name");
    // console.log(userName);
    // // Mapped Types
    // type User = {
    //   id: number;
    //   name: string;
    //   age: number;
    // };
    // type PartialUser = {
    //   [K in keyof User]?: User[K];
    // };
    // // conditional type
    // type IsString<T> = T extends string ? "Yes" : "No";
    // type Test1 = IsString<string>; //Yes
    // type Test2 = IsString<number>; //No
    // type OptionIfString<T> = {
    //   [Key in keyof T]: T[Key] extends string ? T[Key] | undefined : T[Key];
    // };
    // type User = {
    //   id: number;
    //   name: string;
    //   age: number;
    // };
    // type OptinalNameUser = OptionIfString<User>;
    // // output
    // // type OptinalNameUser = {
    // //     id: number;
    // //     name: string | undefined;
    // //     age: number;
    // // }
    // // Template Literal Types
    // type Status = "success" | "error" | "pending";
    // type StatusMessage = `status-${Status}`;
    // // output
    // // type StatusMessage = "status-success" | "status-error" | "status-pending";
    // type RGB = `rgb(${number},${number},${number})`;
    // const color1: RGB = "rgb(23,32,43)";
    // // space is value in this code
    // // 17 Type Guards in Typescript
    // // introduction to type Guards
    // // typeof type Guards
    // function printString(str: string | string[] | null) {
    //   if (str && typeof str === "object") {
    //     for (const s of str) {
    //       console.log(s);
    //     }
    //   } else if (str === "string") {
    //     console.log(str);
    //   } else {
    //     console.log("Pass an array of string or a string");
    //   }
    // }
    // // Truthiness Narrowing
    // type Person = {
    //   name: string;
    //   age?: number;
    // };
    // function printAge(person: Person) {
    //   if (person.age) {
    //     console.log(person.age);
    //   } else {
    //     console.log("Age Unknown");
    //   }
    // }
    // printAge({
    //   name: "Name",
    //   age: "", //invalid only must be number
    // });
    // // Equality Narrowing
    // type circle = {
    //   kind: "circle";
    //   radius: number;
    // };
    // type square = {
    //   kind: "square";
    //   sideLength: number;
    // };
    // type Shape = circle | square;
    // function getArea(shape: Shape) {
    //   if (shape.kind === "circle") {
    //     return Math.PI * shape.radius ** 2;
    //   } else {
    //     return shape.sideLength ** 2;
    //   }
    // }
    // // in operator Narrowing
    // type Circle = {
    //   kind: "circle";
    //   radius: number;
    // };
    // type Square = {
    //   kind: "square";
    //   sideLength: number;
    // };
    // type Shape = Circle | Square;
    // function getArea(shape: Shape) {
    //   if ("radius" in shape) {
    //     return Math.PI * shape.radius ** 2;
    //   } else {
    //     return shape.sideLength ** 2;
    //   }
    // }
    // instanceOf type guards
    class Product {
        constructor(name, price) {
            this.name = name;
            this.price = price;
        }
    }
    class Electronics extends Product {
        constructor(name, price, warranty) {
            super(name, price);
            this.warranty = warranty;
        }
        getPrice() {
            return this.price;
        }
    }
    class Clothing extends Product {
        constructor(name, price, size, material) {
            super(name, price);
            this.size = size;
            this.material = material;
        }
        getPrice() {
            return this.price;
        }
    }
    function displayDetails(product) {
        console.log(`Name ${product.name}`);
        console.log(`Price ${product.getPrice()}`);
        if (product instanceof Electronics) {
            console.log(`Warranty ${product.warranty}`);
        }
        else if (product instanceof Clothing) {
            console.log(`Size ${product.size}`);
            console.log(`Material ${product.material}`);
        }
    }
    const p = new Electronics("", 23, 43);
    displayDetails(p);
});
// 18 Namespace and Module
// introduction to Namespace
// ///<reference path="utils/math-utils.ts"/>
// ///<reference path="utils/string-utils.ts"/>
// let sum = MathUtils.add(2, 4);
// let combined = StringUtils.add("Hello", "World");
// console.log(sum);
// console.log(combined);
//# sourceMappingURL=app.js.map