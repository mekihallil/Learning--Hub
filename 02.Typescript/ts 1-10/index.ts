////started class
// // From Introduction Typescript to Generics

// const safeInt = Number.MAX_SAFE_INTEGER;
// console.log(safeInt);
// const safeIntPlusOne = safeInt + 1;
// const safeIntPlusTwo = safeInt + 2;
// console.log(safeIntPlusOne);
// console.log(safeIntPlusTwo);

// let bigInt1: bigint = BigInt(12);
// let bigInt2: bigint = 1234n;
// console.log(bigInt1);

// let c = bigInt1 + bigInt2;

// console.log(c);
// console.log(typeof c);

// let id: symbol = Symbol(2345);
// let alpha: symbol = Symbol("id");

// let user = {
//   [id]: "0098",
//   name: "Hamza",
//   getId() {
//     return this[id];
//   },
// };

// console.log(user.name);
// console.log(id);
// console.log(user.getId());

// let firstName: Number = 20;

// firstName = 123;

// function nameOne(firstName: Number) {
//   return firstName;
// }

// unknown;

// function multiplyByTwo(number: unknown) {
//   if (typeof number === "number") {
//     return number * 2;
//   } else {
//     return "please Add a Valid Number!";
//   }
// }
// console.log(multiplyByTwo(5));
// console.log(multiplyByTwo("40"));

// //type Alias

// type currentName = string;
// type currentId = number;
// type currentDate = Date;
// type currentSymbol = Symbol;

// let firstname: currentName = "Hamza";
// let id: currentId = 23;
// let date: currentDate = new Date();
// let symbolOne: currentSymbol = Symbol();

// //union type
// type StringOrNumber = string | number;
// type NumberOrUndefined = number | undefined;
// type StringNumberOrUndefined = string | number | undefined;
// type DateOrUndefined = Date | undefined;
// type strOrunde = string | undefined;
// let strOrNumber: StringOrNumber = 1234;

// function print(input: strOrunde) {
//   if (input) {
//     console.log(input);
//   } else {
//     console.log("Please input something to print!");
//   }
// }
// print("");
// print("Just Start to Sucess");

// // Exercise Union type and Type Alias

// let felxiable: any = 100;
// let myStery: unknown = "discover";
// type StringOrNumber = string | number;
// let mixed: StringOrNumber = "TypeScript";

// function typscript() {
//   if (felxiable) {
//     console.log(felxiable);
//     console.log(typeof felxiable);
//   }
// }
// function typscript1() {
//   if (myStery) {
//     console.log(myStery);
//     console.log(typeof myStery);
//   }
// }
// function typscript2() {
//   if (mixed) {
//     console.log(mixed);
//     console.log(typeof mixed);
//   }
// }

// typscript();
// typscript1();
// typscript2();

// // COnditional Types

// type CustomDate = Date;
// type CustomString = string;

// type TrueString = CustomString extends String ? true : false;
// type ConditionalNumber = CustomDate extends Date ? number : string;
// type DateAssignment = CustomDate extends Date ? Date : undefined;

// // Type Hierarchy

// type check = any extends unknown ? true : false;

// const throwError = (errorMsg: string) => {
//   throw new Error(errorMsg);
//   // console.log(errorMsg)
// };
// function throwErrors(errorMsg: string) {
//   throw new Error(errorMsg);
// }

// // Type casting

// let firstName = <any>"Meki";
// let lastName = "Doe" as unknown;

// // user from API

// let user = {
//   name: "Meki",
//   email: "meki@email.com",
// };

// type UserPerson = {
//   name: string;
//   email: string;
// };

// const fetchedUser = () => {
//   return user as UserPerson;
// };

// // Practice

// let city = "New York"; // string
// let population = 8400000; // number
// const age = 32; //32
// let oldAge = 79 as const; //79
// let newAge = oldAge; //79
// let data = new Map(); //any
// let score = [90, 86, 100]; // number
// type Primitive = string | number | boolean; //union
// type CustomName = "John" extends string ? string : "John"; //string
// type CustomAge = typeof newAge extends number ? 79 : number; //79
// type CheckData = typeof data extends Object ? true : false; //true
// type CheckScore = typeof score extends never ? {} : []; //[]

// // Are the following statements valid
// // Check if below lines of code are valid as per TypeScript or not
// // without uncommenting them

// age = 85;
// no;
// score.push(10);
// yes;
// score.push("New Score");
// no;
// let customAge: CustomAge = 50;
// no;
// let Primitive: Primitive = new Date();
// let years: CheckScore = [];

// // working with object

// let person = {
//   name: "Meki",
//   age: 34,
// };

// let car: {} = {
//   brand: "BYD",
//   color: "Black",
// };
// car = [];

// let carNew: {
//   brand: string;
//   color: string;
// } = {
//   brand: "b",
//   color: "Black",
// };

// carNew = [];

// // Type Alias for Objects

// let post: {
//   title: string;
//   content: string;
//   date: Date;
// } = {
//   title: "This is a blog post",
//   content: "Content of the post",
//   date: new Date(),
// };

// type Post = {
//   title: string;
//   content: string;
//   date: Date;
// };
// let post: Post = {
//   title: "This is a blog post",
//   content: "content of the post",
//   date: new Date(),
// };
// let post2: Post = {
//   title: "This is a blog post",
//   content: "content of the post",
//   date: new Date(),
// };

// // Nested objects

// type Auther = {
//   name: string;
//   age: number;
//   email: string;
// };
// type Post = {
//   title: string;
//   content: string;
//   date: Date;
//   auther: Auther;
// };
// let post: Post = {
//   title: "This is a blog post",
//   content: "content of the post",
//   date: new Date(),
//   auther: {
//     name: "Meki",
//     age: 32,
//     email: "meki2gmail.com",
//   },
// };

// // Index signatures With objects

// type Auther = {
//   name: string;
//   age: number;
//   email: string;
//   readonly intelligence: "Human" | "Ai";
// };
// type Award = {
//   [key: string | number]: {
//     name: string;
//     date: Date;
//     age: number;
//   };
// };
// type Post = {
//   title: string;
//   content: string;
//   date: Date;
//   auther: Auther;
//   awards: Award;
//   cetegory?: string;
// };
// let post: Post = {
//   title: "This is a blog post",
//   content: "content of the post",
//   date: new Date(),
//   auther: {
//     name: "Meki",
//     age: 32,
//     email: "meki2gmail.com",
//     intelligence: "Human",
//   },
//   awards: {
//     web: {
//       name: "wab Awards",
//       date: new Date(),
//       age: 32,
//     },
//     109: {
//       name: "wab 3",
//       date: new Date(),
//       age: 78,
//     },
//   },
// };
// console.log(post.awards[109]?.name);

// // Optional And Readonly properties

// let post2: Post = {
//   title: "This is a blog post",
//   content: "content of the post",
//   date: new Date(),
//   auther: {
//     name: "Meki",
//     age: 32,
//     email: "meki2gmail.com",
//     intelligence: "Ai",
//   },
//   awards: {
//     web: {
//       name: "wab Awards",
//       date: new Date(),
//       age: 32,
//     },
//     109: {
//       name: "wab 3",
//       date: new Date(),
//       age: 78,
//     },
//   },
//   cetegory: "Amir",
// };
// console.log(post.auther.age);

// type Cat = {
//   name: string;
//   purrs: boolean;
// };
// type Dog = {
//   name: string;
//   barks: boolean;
//   wags: boolean;
// };

// type CatAndDogUnion = Cat | Dog;

// let cat: CatAndDogUnion = {
//   name: "Belle",
//   purrs: true,
// };

// let Dog: CatAndDogUnion = {
//   name: "Buddy",
//   barks: true,
//   wags: true,
// };

// let hybridAnimal: CatAndDogUnion = {
//   name: "Belle2",
//   purrs: true,
//   wags: true, //Dog object item
// };

// // Discriminating Unions

// type NetworkLoadingState = {
//   state: "loding";
// };

// type NetworkFailedState = {
//   state: "failed";
//   code: number;
// };

// type NetworkSuccessState = {
//   state: "success";
//   responed: {
//     title: string;
//     duration: number;
//     summary: string;
//   };
// };

// type NetworkState =
//   | NetworkLoadingState
//   | NetworkFailedState
//   | NetworkSuccessState;

// function logger(state: NetworkState) {
//   switch (state.state) {
//     case "loding":
//       return "loding ...";
//     case "failed":
//       return `failed ${state.code}`;
//     case "success":
//       return `Success ${state.responed.title}`;
//   }
// }

// // Exercise

// type User = {
//   readonly id: number;
//   name: string;
//   age?: number;
//   contact: {
//     email: string;
//     phone?: number;
//   };
//   preferences: {
//     theme: "light" | "dark";
//     language: "English" | "Spanish";
//   };
//   [key: string]: any;
// };

// const user: User = {
//   id: 2,
//   name: "personal Name",
//   contact: {
//     email: "s@gmail.com",
//   },
//   preferences: {
//     theme: "light",
//     language: "English",
//   },
// };

// // InterSection Type

// type Cat = {
//   name: string;
//   purrs: boolean;
//   color: string;
// };
// type Dog = {
//   name: string;
//   barks: boolean;
//   color: string;
// };
// type HybridAnimal = Dog & Cat;

// let hybridAnimal: HybridAnimal = {
//   name: "mark",
//   purrs: true,
//   barks: true,
//   color: "white",
// };

// // practice strict type

// type Caterer = {
//   name: string;
//   address: string;
//   phone: number;
// };
// type Seats = {
//   [keyof: string]: string;
// };

// type Airplane = {
//   model: string;
//   flightNumber: string;
//   timeOfDeparture: Date;
//   timeOfArrival: Date;
//   caterer: Caterer;
//   seats: Seats;
// };

// let airplane: Airplane = {
//   model: "Airbus A380",
//   flightNumber: "A2201",
//   timeOfDeparture: new Date(),
//   timeOfArrival: new Date(),
//   caterer: {
//     name: "Special Food Ltd",
//     address: "484, Some Street, New York",
//     phone: 7867856751,
//   },
//   seats: {
//     A1: "John Doe",
//     A2: "Mark Doe",
//     A3: "Sam Doe",
//   },
// };

// // Strictly Typing Array

// let a: number[] = [1, 2, 3, 4];
// let b: Array<string> = ["name"];
// let c: (number | string | boolean)[] = [1, "String in Array", true];

// type Caterer = {
//   name: string;
//   address: string;
//   phone: number;
// };
// type Seats = {
//   [keyof: string]: string;
// };

// type Airplanes = {
//   model: string;
//   flightNumber: string;
//   timeOfDeparture: Date;
//   timeOfArrival: Date;
//   caterer: Caterer;
//   seats: Seats;
// };

// type Airplane = Airplanes[];

// let airplane: Airplane = [
//   {
//     model: "Airbus A380",
//     flightNumber: "A2201",
//     timeOfDeparture: new Date(),
//     timeOfArrival: new Date(),
//     caterer: {
//       name: "Special Food Ltd",
//       address: "484, Some Street, New York",
//       phone: 7867856751,
//     },
//     seats: {
//       A1: "John Doe",
//       A2: "Mark Doe",
//       A3: "Sam Doe",
//     },
//   },
// ];

// // Introduction of tuples

// let person: [string, string, number] = ["hamza", "muha", 12];

// type User = [string, string, number, string?];
// let user: User = ["hamza", "moha", 32]; // valid
// let user1: User = ["hamza", "moha", 32, "hmaza@gmail.com"]; //valid

// type StringBooleanNumber = [string, boolean, number];
// let stringBooleanNumber: StringBooleanNumber = ["Hamza", true, 3];

// type NumberStringBoolean = [number, string, ...boolean[]];
// let numberStringBoolean: NumberStringBoolean = [32, "string", true]; //valid
// let numberStringBoolean1: NumberStringBoolean = [32, "string"]; //valid
// let numberStringBoolean2: NumberStringBoolean = [32, true, "string"]; //invalid

// // ReadOnly Array and tuples

// let number: readonly number[] = [1, 2, 3];

// number.push(2); // can't change

// type ReadOnlyTuple = readonly [string, string, number];
// let readonlytuple: ReadOnlyTuple = ["name", "name", 3];

// readonlytuple[0] = "name2"; // can't change

// // Exercise

// type NumberArray = number[];

// let readOnlyNumbers: ReadonlyArray<number> = [1, 2, 3];

// type NumberStringTuple = [number, string];

// let ageNameTuple: NumberStringTuple = [30, "john"];

// const readOnlyTuple: Readonly<(string | number)[]> = [3, "name"];

// // Understanding of Enums

// const LOADING = "loading";
// const STOPPING = "stopped";

// enum Direction {
//   Up = 3,
//   Down,
//   Left = 3,
//   Right,
// }
// console.log(Direction.Down);

// enum Roles {
//   ADMIN = "admin",
//   AUTHER = "auther",
//   EDITOR = "editor",
// }

// type person = {
//   name: string;
//   email: string;
//   password: string;
//   role: Roles;
// };

// const Person: person = {
//   name: "Hamza",
//   email: "h@gmail.com",
//   password: "dhjsd23",
//   role: Roles.ADMIN,
// };
// console.log(Person);

// // Enums VS Objects

// enum Direction {
//   Up,
//   Down,
//   Left,
//   Right,
// } // it convert to js

// const enum EDirection {
//   Up,
//   Down,
//   Left,
//   Right,
// } // it not conver to js it only cover to the value

// const ODirection = {
//   Up: 1,
//   Down: 4,
//   Left: 3,
//   Right: 6,
// } as const; //when you add 'as const' it can not change the value

// // Computed Enums

// enum AccessPermissions {
//   None = 0,
//   Read = 1,
//   Write = 2,
//   ReadWrite = Read + Write,
//   Delete = 4,
//   All = ReadWrite | Delete,
// }

// console.log(AccessPermissions.ReadWrite);
// console.log(AccessPermissions.All);

// //  Enum as union and type

// enum ShapeKind {
//   Circle = "circle",
//   Square = "Square",
// }

// type Circle = {
//   Kind: ShapeKind.Circle;
//   radius: number;
// };

// type Square = {
//   Kind: ShapeKind.Square;
//   sidelength: number;
// };

// let square: Square = {
//   Kind: ShapeKind.Square,
//   sidelength: 100,
// };
// let circle: Circle = {
//   Kind: ShapeKind.Circle,
//   radius: 100,
// };

// function printShape(shape: Circle) {
//   console.log(shape);
// }
// printShape(circle);

// // Exercise

// enum Day {
//   sunday,
//   monday,
//   tuesday,
//   wendsday,
//   thursday,
//   friday,
//   saterday,
// }
// enum Status {
//   PENDING = "pending",
//   IN_PROGRESS = "In Progress",
//   COMPLETED = "completed",
//   CANCELLED = "cancelled",
// }
// const today: Day = Day.friday;
// const currentStatus: Status = Status.IN_PROGRESS;

// // Practice
// let numbers: number[] = [12];
// let strings: string[] = ["n"];

// let perosn: [string, number] = ["name", 3];

// let color: readonly string[] = ["color", "fdds"];
// const point: readonly [number, number] = [10, 20];

// enum StatusEnum {
//   Active = "Active",
//   Inactive = "inactive",
//   Pending = "Pending",
// }

// const Status = {
//   Active: "Active",
//   Inactive: "inactive",
//   Pending: "Pending",
// } as const;

// // Declaring Functions

// // named function
// function intro(name: string, age: number): string {
//   return `My name is ${name} and I am ${age} years old.`;
// }
// // Function expression
// const intro2 = function (name: string, age: number): string {
//   return `My name is ${name} and I am ${age} years old.`;
// };
// // Array functions
// const intro3 = (name: string, age: number): string | number => {
//   return 123;
// };

// // Default and optional parameters

// function intro(name: string, age: number, country?: string): string {
//   return `My name is ${name} and I am ${age} years old.`;
// }

// intro("hamza2", 22);
// intro("hamza", 21, "Ethi");

// // custom parameters and return types

// enum AgeUnity {
//   Year = "years",
//   Months = "months",
// }
// type person = {
//   name: string;
//   age: number;
//   ageUnity: AgeUnity;
// };

// const Person: person = {
//   name: "Hamza",
//   age: 23,
//   ageUnity: AgeUnity.Year,
// };

// function converAgeToMonths(Person: person): person {
//   if (Person.ageUnity === AgeUnity.Year) {
//     Person.age = Person.age * 12;
//     Person.ageUnity = AgeUnity.Months;
//   }
//   return Person;
// }
// console.log(converAgeToMonths(Person));

// // Function call Signatures

// enum AgeUnity {
//   Year = "years",
//   Months = "months",
// }
// type GreetFunction = (greeting: string) => string;
// type person = {
//   name: string;
//   age: number;
//   ageUnity: AgeUnity;
//   greet: GreetFunction;
// };

// const Person: person = {
//   name: "Hamza",
//   age: 23,
//   ageUnity: AgeUnity.Year,
//   greet: (greeting) => {
//     return `${greeting} ${Person.name}`;
//   },
// };

// function converAgeToMonths(Person: person): person {
//   if (Person.ageUnity === AgeUnity.Year) {
//     Person.age = Person.age * 12;
//     Person.ageUnity = AgeUnity.Months;
//   }
//   return Person;
// }
// console.log(Person.greet("Hi"));

// // Coding Exersice

// type Greet = (name: string) => string;
// const name: string = "Guest";
// const GreedFunction: Greet = (name: string = "Guest"): string => {
//   return `Hi ${name} `;
// };
// console.log(GreedFunction());

// type AreaFunction = (width: number, height: number) => number;
// const calulateArea: AreaFunction = (width: number, height: number = 10) => {
//   return width * height;
// };
// console.log(calulateArea(2, 50));

// type StatusFunction = (isActive?: boolean) => string;
// const checkStatus: StatusFunction = (isActive: boolean = true) => {
//   return isActive ? "Active" : "Inactive";
// };
// console.log(checkStatus(false));

// // Anonymous Functions

// const students: string[] = ["A/Rahman", "Hamza", "Bahr"];

// students.map((student) => {
//   console.log(student);
// });

// students.map(function (student) {
//   console.log(student);
// });

// // Void and never types

// //  void
// function sendEmail(userEmail: string): void {
//   console.log(` Sending email to ${userEmail}...`);
//   // Imagine sending email logic here
// }
// sendEmail("user@example.com");

// // Never

// function throwError(error: string): never {
//   throw new Error(error);
// }

// type check = never extends void ? true : false;
// type check2 = void extends never ? true : false;

// // Async Function
// async function namefunction(id: number): Promise<any> {}

// const arrayfunction = async (): Promise<any> => {};

// async function returnString(id: number): Promise<string> {
//   return Promise.resolve("success");
// }

// type user = {
//   name: string;
//   age: number;
// };

// const retuenuser = async (): Promise<user> => {
//   return Promise.resolve({ name: "Hamza", age: 2 });
// };
// console.log(retuenuser());

// //  Rest Parameters and Arguments
// // parameters

// function multipleBy(by: number, ...numbers: number[]) {
//   return numbers.map((number) => {
//     return by * number;
//   });
// }
// console.log(multipleBy(2, 3, 4, 5, 6, 7));
// // Argument

// const args: [number, number] = [8, 6];
// const angle = Math.atan2(...args);
// console.log(angle);

// // Parameter Destructuring
// type Numbers = {
//   a: number;
//   b: number;
//   c: number;
// };
// let numbers: Numbers = {
//   a: 3,
//   b: 4,
//   c: 8,
// };
// function sum({ a, b, c }: Numbers) {
//   return a + b + c;
// }
// console.log(sum(numbers));

// // function overloading
// const str = "Hello, World!";

// const part1 = str.slice(7);
// const part2 = str.slice(7, 10);
// console.log(part1);
// console.log(part2);

// type Reservation = {
//   departureDate: Date;
//   returnDate?: Date;
//   departingFrom: string;
//   destination: string;
// };

// type Reserve = {
//   (
//     departureDate: Date,
//     returnDate: Date,
//     departingFrom: string,
//     destination: string
//   ): Reservation | never;
//   (departureDate: Date, departingFrom: string, destination: string):
//     | Reservation
//     | never;
// };

// const reserve: Reserve = (
//   departureDate: Date,
//   returnDateOrDepartingFrom: string | Date,
//   departingFromOrDestination: string,
//   destination?: string
// ) => {
//   if (returnDateOrDepartingFrom instanceof Date && destination) {
//     return {
//       departureDate: departureDate,
//       returnDate: returnDateOrDepartingFrom,
//       departingFrom: departingFromOrDestination,
//       destination: destination,
//     };
//   } else if (typeof returnDateOrDepartingFrom === "string") {
//     return {
//       departureDate: departureDate,
//       departingFrom: returnDateOrDepartingFrom,
//       destination: departingFromOrDestination,
//     };
//   }
//   throw new Error("Please provide valid detailsto reserve a ticket");
// };

// console.log(reserve(new Date(), new Date(), "Ethiopia", "Addis Ababa"));
// console.log(reserve(new Date(), "Ethiopia", "Addis Ababa"));

// // practice functions in typescript

// const greet = (name: string): string => {
//   return `Hello ${name}`;
// };
// console.log(greet("meki"));

// type Product = {
//   id: number;
//   name: string;
// };

// const getProduct = (id: number): Product => {
//   return { id, name: "Product" };
// };
// console.log(getProduct(4));

// // function signature
// type Calculator = (a: number, b: number) => number;

// const add: Calculator = (a, b) => a + b;
// const sub: Calculator = (a, b) => a - b;

// console.log(add(2, 3));
// console.log(sub(6, 2));

// const logMessage = (message: string): void => {
//   console.log(message);
// };
// const throwError = (message: string): never => {
//   throw new Error(message);
// };

// // Generics
// // named function with function key word
// function returnParams<Type>(param: Type): Type {
//   return param;
// }

// const return1 = returnParams<string>("123");
// const return2 = returnParams<number>(123);

// //Array function
// const myParam: <T>(param: T) => T = (param) => param;
// const paramse: <W>(param: W) => W = (value) => value;

// //Function expression
// const myparam2 = <U>(param: U): U => {
//   return param;
// };
// type ObjectType = {
//   myParam: <V, U>(param: U, param2: V) => U | V;
// };
// type MyParam = <K>(param: K) => K;

// // Generics Function Declarations

// type GetFirstElement = <T>(arr: T[]) => T | undefined;

// const getNumber: GetFirstElement = (arr) => {
//   return arr[0];
// };

// const s = [1, 2, 3, 4];
// const d = ["sun", "moon", "Earth"];
// let numbergit = getNumber(s);
// let stringgit = getNumber(d);
// console.log(numbergit);
// console.log(stringgit);

// // Generic and constraints With Arrays

// const s = [1, 2, 3, 4];
// const d = ["sun", "moon", "Earth"];

// type HasLength = {
//   length: number;
// };

// function logLength<T extends HasLength>(item: T): void {
//   console.log(item.length);
// }

// logLength(s); //valid
// logLength(d); //valid
// logLength("name"); //valid
// logLength({ name: "Hamza", age: 23 }); //invalid
// logLength({ name: "Hamza", length: 23 }); //valid

// // Generic with Objects
// type KeyValuePair<K, V> = {
//   key: K;
//   value: V;
// };

// let stringNumberPair: KeyValuePair<string, number> = {
//   key: "age",
//   value: 30,
// };

// let numberArrayPair: KeyValuePair<number, string[]> = {
//   key: 1234,
//   value: ["a"],
// };
// type hasId = {
//   id: number;
// };
// function printId<T extends hasId>(obj: hasId) {
//   console.log(obj.id);
// }

// let car = {
//   id: 1232,
//   name: "Hamza",
//   age: 23,
// };
// printId(car); //valid

// let brand = {
//   name: "tesla",
//   model: 2030,
// };
// printId(brand); //invalid b/c do not have id

// // Keyof Type Operator
// type Events = {
//   id: number;
//   date: Date;
//   type: "indoor" | "outdoor";
// };

// type UnionOfKeysOfEvents = keyof Events;

// let idOfEvent: UnionOfKeysOfEvents = "id"; //valid
// let nameOfEvent: UnionOfKeysOfEvents = "name"; //invalid b/c doesn't set of an Events

// // Index Signature
// type Numeric = {
//   [key: number]: string;
// };
// type NumericKeyOf = keyof Numeric; //only number not string

// type numberAndString = {
//   [key: string]: number;
// };
// type numberAndStringKeyOf = keyof numberAndString;
// // contain number & string in the first data type declaration

// let stringObject: numberAndString = {
//   10: 3, //valid
//   second: 3, //valid
// };
// console.log(stringObject[10]); //valid output:3
// console.log(stringObject["10"]); //valid output:3

// // Optinal method

// type Person = {
//   name: string;
//   age: number;
//   address: string;
// };

// type PartialPerson = {
//   [K in keyof Person]?: Person[K];
// };
// let partial: PartialPerson = {
//   name: "Hamza",
//   age: 23,
// };

// async function fetchData<T = any>(url: string): Promise<T> {
//   const responed = await fetch(url);
//   const data = await responed.json();
//   return data;
// }

// async function fetchDefault() {
//   const data = await fetchData("https://jsonplaceholder.typicode.com/posts/1");
//   console.log(data);
// }
// fetchDefault();

// // implementing A polymoephic function
// const filter = (array: any[], predicates: (item: any) => boolean) => {
//   let result: any[] = [];
//   for (let i = 0; i < array.length; i++) {
//     if (predicates(array[i])) {
//       result.push(array[i]);
//     }
//   }
//   return result;
// };

// let numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// function predicate(item: number) {
//   return item > 7;
// }
// console.log(filter(numbers, predicate));

// let animal = ["cat", "dog", "rat"];
// function filterani(item: string) {
//   return item === "cat";
// }
// console.log(filter(animal, filterani));

// // using Generics instead of function Overloads
// const filter = <T>(array: T[], predicates: (item: T) => boolean): T[] => {
//   let result: T[] = [];
//   for (let i = 0; i < array.length; i++) {
//     if (predicates(array[i] as T)) {
//       result.push(array[i] as T);
//     }
//   }
//   return result;
// };
// let numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// function predicate(item: number) {
//   return item > 7;
// }
// console.log(filter(numbers, predicate));

// let animal = ["cat", "dog", "rat"];
// function filterani(item: string) {
//   return item === "cat";
// }
// console.log(filter(animal, filterani));

// //Practice implement Map Function
// const map = <T, U>(array: T[], func: (item: T) => U): (T | U)[] => {
//   if (array.length === 0) {
//     return array;
//   }
//   let result: U[] = [];

//   for (let i = 0; i < array.length; i++) {
//     result.push(func(array[i] as T));
//   }
//   return result;
// };

// let number = [23, 4, 32, 65, 78, 54];
// const converted = map(number, (num) => num.toString());
// console.log(converted);

// // other Method of mapping
// const Numbers = [23, 2, 43, 54, 3];
// let result: any = [];
// const maps = Numbers.map((num) => {
//   return result.push(num * 6);
// });
// console.log(result);

// // second other Map methods

// let num = [3, 4, 5, 6, 7, 8];
// const converted1 = map(num, (nums) => nums * 3);
// console.log(converted1);
