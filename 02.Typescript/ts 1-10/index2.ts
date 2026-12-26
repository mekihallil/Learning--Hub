// // started class
// // Classes in Typescript to
// // Abstaract classes and Interface classes

// class User {
//   name = "Hamza";
//   email = "Hamza@gmail.com";

//   greet() {
//     return `Hello Hamza`;
//   }
// }
// // when it can not work run in terminal this code 'tsc index.ts'
// let user = new User();
// console.log(user);
// console.log(user.greet());

// // constructor function and this Keyword
// class User {
//   name: string;
//   email: string;

//   constructor(name: string, email: string) {
//     this.name = name;
//     this.email = email;
//   }

//   greet() {
//     return `Hello ${this.name}`;
//   }
// }
// const user: User = new User("A/rahman", " a/rahman@gmail.com");
// const user2: User = new User("Bahr", " bahr@gmail.com");

// console.log(user);
// console.log(user.greet());
// console.log(user2);
// console.log(user2.greet());

// // Optional and readonly fields
// class User {
//   name: string;
//   readonly email: string; //readonly
//   lastName?: string | undefined; //Optional
//   constructor(name: string, email: string, lastName?: string) {
//     this.name = name;
//     this.email = email;
//     this.lastName = lastName;
//   }

//   greet() {
//     return `Hello ${this.name}`;
//   }
// }
// const user = new User("A/rahman", " a/rahman@gmail.com");
// const user2 = new User("Bahr", " bahr@gmail.com", "Aman");

// console.log(user);
// console.log(user.greet());
// console.log(user2);
// console.log(user2.greet());

// //Inheritance With Classes
// class User {
//   name: string;
//   readonly email: string; //readonly
//   lastName?: string | undefined; //Optional
//   constructor(name: string, email: string, lastName?: string) {
//     this.name = name;
//     this.email = email;
//     this.lastName = lastName;
//   }

//   greet() {
//     return `Hello ${this.name}`;
//   }
// }
// class Admin extends User {
//   //using the first calss like Dtype
//   isAdmin: boolean = true;
// }
// const user = new User("A/rahman", " a/rahman@gmail.com");
// const admin = new Admin("Hamza", " hamza@gmail.com");

// console.log(user);
// console.log(admin);

// // Super Method

// class User {
//   name: string;
//   readonly email: string; //readonly
//   lastName?: string | undefined; //Optional
//   constructor(name: string, email: string, lastName?: string) {
//     this.name = name;
//     this.email = email;
//     this.lastName = lastName;
//   }
//   greet() {
//     return `Hello ${this.name}`;
//   }
// }
// class Admin extends User {
//   isAdmin: boolean = true;
//   userReport: number;
//   constructor(
//     name: string,
//     email: string,
//     userReport: number,
//     lastName?: string
//   ) {
//     // this super method help to call the parent or the first class
//     //  data type to the second class for unnecessary repeting
//     super(name, email, lastName);
//     this.userReport = userReport;
//   }
// }
// const user = new User("A/rahman", " a/rahman@gmail.com");
// const admin = new Admin("Hamza", " hamza@gmail.com", 23);

// // Practice problem

// class Book {
//   title: string;
//   author: string;
//   yearPublished?: number;
//   readonly ISBN: string;

//   constructor(
//     title: string,
//     author: string,
//     ISBN: string,
//     yearPublished?: number
//   ) {
//     this.title = title;
//     this.author = author;
//     this.ISBN = ISBN;
//     if (yearPublished) {
//       this.yearPublished = yearPublished;
//     }
//   }
//   getDetail() {
//     return `${this.title} by ${this.author}  ${this.ISBN} in ${this.yearPublished}year`;
//   }
// }
// const firstBook = new Book("This title", "The blue sky", "International", 2015);

// function logBookDetail(book: Book) {
//   console.log(`Title: ${book.title}`);
//   console.log(`Author: ${book.author}`);
//   console.log(`ISBN: ${book.ISBN}`);
//   if (book.yearPublished) {
//     console.log(`Year Publised: ${book.yearPublished}`);
//   }
// }
// // logBookDetail(firstBook);
// class Ebook extends Book {
//   filesize: number;
//   format: string;

//   constructor(
//     title: string,
//     author: string,
//     ISBN: string,
//     filesize: number,
//     format: string,
//     yearPublished?: number
//   ) {
//     super(title, author, ISBN, yearPublished);
//     this.filesize = filesize;
//     this.format = format;
//   }
//   getDetail() {
//     return `${this.title} by ${this.author}  ${this.ISBN} file size is: ${this.filesize}
// this book format is ${this.format} in ${this.yearPublished}year`;
//   }
// }
// const firstEBook = new Ebook(
//   "This title",
//   "The blue sky",
//   "International",
//   200,
//   "brand",
//   2025
// );
// logBookDetail(firstEBook);

// user.ISBN = "books";

// // Access Modifiers:- Public, Protected and Private
// // Public method:- can use in object out of the class, in the parent
// // class and in child class
// // Protected Method:- can use in parent and child class only not use in
// // object out of the class
// // Private Method:- can only use in the parent class

// // Overriding Method In child class
// // Write the same property in the parent and child class

// // Shorthand For constructor
// class User {
//   constructor(
//     public name: string, //|
//     public readonly email: string, //|this are updated
//     public lastName?: string //|
//   ) {}
//   greet() {
//     return `Hello ${this.name}`;
//   }
// }
// class Admin extends User {
//   isAdmin: boolean = true;
//   constructor(
//     name: string,
//     email: string,
//     public userReport: number,
//     lastName?: string
//   ) {
//     super(name, email, lastName);
//   }
// }
// const user = new User("A/rahman", " a/rahman@gmail.com");
// const admin = new Admin("Hamza", " hamza@gmail.com", 23);

// // More Control Over Classes
// class Person {
//   public fullName: string;
//   constructor(
//     public firstName: string,
//     public lastName: string,
//     public age: number
//   ) {
//     if (age > 200 || age < 0) {
//       //control the abave class
//       throw new Error("Inter the Your exact Age 1-200");
//     }
//     this.fullName = `${this.age}`; //this is the best way to return
//   }
//   // public getName(){
//   //   return this.firstName;
//   // }
// }
// const Mark = new Person("Mark", "dol", 20);
// console.log(Mark.fullName);

// // Using Mutators-Setters and Getters
// class Person {
//   private _age?: number; //must use when you set the value
//   constructor(public firstName: string, public lastName: string) {}
//   public set age(age: number) {
//     if (age > 200 || age < 0) {
//       throw new Error("Inter the Your exact Age 1-200");
//     }
//     this._age = age;
//   }
//   // creating get function for print out the value of set
//   public get age() {
//     if (this._age === undefined) {
//       throw new Error("Enter the valid age");
//     }
//     return this._age;
//   }

//   public get getName() {
//     return `${this.firstName} ${this.lastName}`;
//   }
// }
// const Mark = new Person("Mark", "dol");
// Mark.age = 43;
// console.log(Mark.getName); //you not need '()' icon for get function
// console.log(Mark.age); //you not need '()' icon for get function

// // Static Members
// class Mathrics {
//   static max(num1: number, num2: number) {
//     return num1 * num2;
//   }
// }
// console.log(Mathrics.max(10, 30));

// class Counter {
//   static counter = 0;

//   static increment() {
//     Counter.counter++;
//   }
// }

// console.log(Counter.counter); //the value is before increment: 0;
// Counter.increment(); //add the counter by 1;
// console.log(Counter.counter); //the value is before increment: 1;

// // Generics With Classes
// class Box<T> {
//   private _value: T;

//   constructor(value: T) {
//     this._value = value;
//   }
//   get value() {
//     return this._value;
//   }
//   set value(newValue: T) {
//     this.value = newValue;
//   }
// }
// const valuesArea = new Box(89); //number
// // the value is depand on the Box data type it affect the generica sign
// valuesArea.value = 34; //number

// const valuesArea2 = new Box("String"); // string
// // the value is depand on the Box data type it affect the generica sign
// valuesArea2.value = "string"; //string

// //Generics Use Case
// type Identifiable = {
//   id: number;
// };
// class Repository<T extends Identifiable> {
//   private items: T[] = [];

//   add(item: T) {
//     this.items.push(item);
//   }
//   getById(id: number): T | undefined {
//     return this.items.find((item) => item.id === id);
//   }
//   getAll(): T[] {
//     return this.items;
//   }
//   removeItemById(id: number) {
//     this.items = this.items.filter((item) => item.id !== id);
//   }
// }
// type user = Identifiable & {
//   name: string;
//   email: string;
// };
// // concrete Implemantaion with user types
// type Books = Identifiable & {
//   title: string;
//   ISBN: number;
// };
// const BookRepository = new Repository<Books>();
// BookRepository.add({
//   id: 4,
//   title: "The sky",
//   ISBN: 234567,
// });

// const userRepository = new Repository<user>();
// userRepository.add({
//   id: 1,
//   name: "Aaymen",
//   email: "Aymen@gmail.com",
// });
// console.log(userRepository.getById(1));

// // Composing New Classes With Mixins
// type Constractors = new (...args: any[]) => {};

// function TimeStamp<T extends Constractors>(Base: T) {
//   return class extends Base {
//     protected CompanyName: string = "Tech solution ";
//     protected timestamp: Date = new Date();

//     getTimestamp() {
//       return this.CompanyName, this.timestamp;
//     }
//   };
// }
// class User {
//   constructor(public name: string, public lastName: string) {}
// }
// // the first you can create a variable the first it will print
// class UserWithTimestamp extends TimeStamp(User) {
//   constructor(name: string, lastName: string, public age: number) {
//     super(name, lastName);
//   }
//   displayInfo() {
//     console.log(`
//       Name: ${this.name}
//       LastName: ${this.lastName}
//       This my Age: ${this.age}`);
//     console.log(this.getTimestamp());
//   }
// }
// const user: UserWithTimestamp = new UserWithTimestamp("Hamza", "Muhammed", 30);
// user.displayInfo();

// // Addtional Examples
// type Constractor = new (...args: any[]) => {};

// function TimeStamp2<T extends Constractor>(Base: T) {
//   return class extends Base {
//     protected CompanyName: string = "Tech solution ";
//     protected timestamp: Date = new Date();

//     getTimestamp() {
//       return this.CompanyName, this.timestamp;
//     }
//   };
// }
// //user 2
// class User2 {
//   constructor(public name: string) {}
// }
// const User2WithName = TimeStamp2(User2);
// const user2 = new User2WithName("Bahr");
// console.log(user2);

// // user3
// class User3 {
//   constructor(public name: string) {}
// }
// const UserWithName = TimeStamp2(User3);
// const user3 = new UserWithName("Hamza");
// console.log(user3);

// // Practice Exercise

// class Employee {
//   public static companyName: string = "IT solution";

//   constructor(
//     public name: string,
//     public age: number,
//     private _salary: number,
//     protected id: number
//   ) {}

//   get getsalary(): number {
//     return this._salary;
//   }
//   set setValue(newSalary: number) {
//     if (newSalary >= 0) {
//       this._salary = newSalary;
//     }
//   }
//   static getCompanyName(): string {
//     return Employee.companyName;
//   }
//   getDetails() {
//     return `Name: ${this.name} Age: ${this.age} Salary: ${this._salary}`;
//   }
// }
// class Manager extends Employee {
//   constructor(
//     name: string,
//     age: number,
//     _salary: number,
//     id: number,
//     public department: string
//   ) {
//     super(name, age, _salary, id);
//   }
//   getDetails() {
//     return `${super.getDetails()}
//     Department: ${this.department}`;
//   }
// }

// const newAdd = new Employee("Hamza", 32, 3, 2);
// newAdd.setValue = 67;
// const getManage = new Manager("Hamza", 32, 3, 2, "Tech");
// console.log(getManage.getDetails());

// //  Abstract class
// type Holiday = {
//   date: Date;
//   reason: string;
// }[];
// abstract class Department {
//   protected abstract holidays: Holiday;
//   protected constructor(protected name: string) {}
// }

// class ItDepartment extends Department {
//   protected holidays: Holiday = [];
// }
// class AdminDepartment extends Department {
//   protected holidays: Holiday = [];
// }

// // Shared methods in Abstract classes
// // and Protected constructor And child
// type Holidays = {
//   date: Date;
//   reason: string;
// }[];
// abstract class Department {
//   protected abstract holidaysi: Holidays;
//   protected constructor(protected name: string, protected Year: number) {}

//   public addHolidays(holidays: Holidays) {
//     if (Array.isArray(holidays)) {
//       for (const holiday of holidays) {
//         this.holidaysi.push(holiday);
//       }
//     }
//   }
// }

// class ItDepartment extends Department {
//   protected holidaysi: Holidays = [];
//   constructor() {
//     // protecting the value to be change by outside the class
//     // adding value in child class
//     super("IT Department", 10);
//   }
// }
// class AdminDepartment extends Department {
//   protected holidaysi: Holidays = [];
//   constructor() {
//     // protecting the value to be change by outside the class
//     // adding value in child class
//     super("Admin Department", 12);
//   }
// }

// // Adding Holidays To Classes and
// // Print Holidays Methods

// type Holidays = {
//   date: Date;
//   reason: string;
// }[];
// abstract class Department {
//   protected abstract holidaysi: Holidays;
//   protected constructor(protected name: string, protected Year: number) {}

//   public addHolidays(holidays: Holidays) {
//     if (Array.isArray(holidays)) {
//       for (const holiday of holidays) {
//         this.holidaysi.push(holiday);
//       }
//     }
//   }
//   // Print Holidays Method
//   public printHolidays() {
//     if (this.holidaysi.length === 0) {
//       return console.log("There is no any Holidays");
//     }
//     console.log("Here is list of Holidays");
//     this.holidaysi.forEach(
//       (holiday: { date: Date; reason: string }, index: number) => {
//         console.log(`${index + 1}. ${holiday.date}, ${holiday.reason}`);
//       }
//     );
//   }
// }
// class ItDepartment extends Department {
//   protected holidaysi: Holidays = [];
//   constructor() {
//     super("IT Department", 10);
//   }
// }
// class AdminDepartment extends Department {
//   protected holidaysi: Holidays = [];
//   constructor() {
//     super("Admin Department", 12);
//   }
// }
// // Add value for it Department
// const itHoliday = [
//   {
//     date: new Date(2025, 10, 1),
//     reason: "Eid",
//   },
//   {
//     date: new Date(2025, 12, 1),
//     reason: "Eid",
//   },
// ];
// const itDepartment: ItDepartment = new ItDepartment();
// itDepartment.addHolidays(itHoliday);

// // Add value for Admin Department
// const adminHoliday = [
//   {
//     date: new Date(2025, 10, 1),
//     reason: "Admin",
//   },
//   {
//     date: new Date(2025, 12, 1),
//     reason: "Admin II",
//   },
// ];
// const adminDepartment: AdminDepartment = new AdminDepartment();
// adminDepartment.addHolidays(adminHoliday);

// // old method
// // console.log(itDepartment);
// // console.log(adminDepartment);
// // new method
// itDepartment.printHolidays();
// adminDepartment.printHolidays();

// // Method Overriding in Child Class

// type Holidays = {
//   date: Date;
//   reason: string;
// }[];
// abstract class Department {
//   protected abstract holidaysi: Holidays;
//   protected constructor(protected name: string, protected Year: number) {}

//   public addHolidays(holidays: Holidays) {
//     if (Array.isArray(holidays)) {
//       for (const holiday of holidays) {
//         this.holidaysi.push(holiday);
//       }
//     }
//   }
//   // create abstract method to infoce the child class the-
//   // same code
//   public abstract printHolidays(): void;
// }
// class ItDepartment extends Department {
//   protected holidaysi: Holidays = [];
//   constructor() {
//     super("IT Department", 10);
//   }
//   // (Overriding)implementating the value it self (print out)
//   public printHolidays() {
//     if (this.holidaysi.length === 0) {
//       return console.log("There is no any Holidays");
//     }
//     console.log(`Here is list of Holidays ${this.name}, ${this.Year}`);
//     this.holidaysi.forEach(
//       (holiday: { date: Date; reason: string }, index: number) => {
//         console.log(`${index + 1}. ${holiday.date}, ${holiday.reason}`);
//       }
//     );
//   }
// }
// class AdminDepartment extends Department {
//   protected holidaysi: Holidays = [];
//   constructor() {
//     super("Admin Department", 12);
//   }

//   public printHolidays() {
//     if (this.holidaysi.length === 0) {
//       return console.log("There is no any Holidays");
//     }
//     console.log(`Here is list of Holidays ${this.name} ${this.Year}`);
//     this.holidaysi.forEach(
//       (holiday: { date: Date; reason: string }, index: number) => {
//         console.log(`${index + 1}. ${holiday.date}, ${holiday.reason}`);
//       }
//     );
//   }
// }
// // Add value for it Department
// const itHoliday = [
//   {
//     date: new Date(2025, 10, 1),
//     reason: "Eid",
//   },
//   {
//     date: new Date(2025, 12, 1),
//     reason: "Eid",
//   },
// ];
// const itDepartment: ItDepartment = new ItDepartment();
// itDepartment.addHolidays(itHoliday);

// // Add value for Admin Department
// const adminHoliday = [
//   {
//     date: new Date(2025, 10, 1),
//     reason: "Admin",
//   },
//   {
//     date: new Date(2025, 12, 1),
//     reason: "Admin II",
//   },
// ];
// const adminDepartment: AdminDepartment = new AdminDepartment();
// adminDepartment.addHolidays(adminHoliday);

// itDepartment.printHolidays();
// adminDepartment.printHolidays();

// // Introduction of Interface
// interface User {
//   userName: string;
//   email: string;
//   login(): void;
// }
// class Admin implements User {
//   constructor(
//     public userName: string,
//     public email: string,
//     public adminLevel: number
//   ) {}

//   login(): void {
//     console.log("Admin is now logged in");
//   }
// }

// class Customer implements User {
//   constructor(public userName: string, public email: string) {}

//   login(): void {
//     console.log("Customer is now logged in");
//   }
// }

// class Auth {
//   public static login(user: User) {
//     user.login();
//   }
// }

// const admin: Admin = new Admin("hamza", "@gmail.com", 3);
// const customer: Customer = new Customer("hamza", "@gmail.com");

// // so login act as interface
// Auth.login(admin);
// Auth.login(customer);

// // Declaring to Interfaces
// interface User {
//   name: string;
//   email: string;
//   age: number;
//   phone?: number;
//   greet?: () => void;
// }

// const user: User = {
//   name: "user name",
//   email: "email of user",
//   age: 32,
// };

// // Extending interface using extends keyword
// // and Inheriting from Multiple Interfaces

// enum Roles {
//   admin = "admin",
//   author = "author",
//   editor = "editor",
// }

// interface Role {
//   role: Roles;
// }

// enum PermissionsList {
//   read = "read",
//   write = "write",
//   execute = "execute",
// }
// interface UserPermissions {
//   permissions: PermissionsList[];
// }

// interface User {
//   name: string;
//   email: string;
//   phone: number;
//   gender: "male" | "female";
// }

// // multiple interface in one interface
// interface AdminUser extends User, Role, UserPermissions {
//   numberOfUserReporting: number;
// }
// interface UserWithExtends extends User {
//   address: string;
// }

// const user: User = {
//   name: "",
//   email: " ",
//   phone: 678,
//   gender: "male",
// };
// const userwith: UserWithExtends = {
//   name: "",
//   email: " ",
//   phone: 678,
//   gender: "male",
//   address: "address",
// };

// const userRoleInThisCompany: AdminUser = {
//   name: "hamza",
//   email: "hamza@gmial.com",
//   phone: 23,
//   gender: "male",
//   role: Roles.admin,
//   permissions: [
//     PermissionsList.execute,
//     PermissionsList.read,
//     PermissionsList.write,
//   ],
//   numberOfUserReporting: 5,
// };
// console.log(userRoleInThisCompany);

// // interface and Generics,
// // Assigning Generics To interface
// // Using Multiple Types of Generics

// enum AutomobileTypes {
//   car = "car",
//   bus = "bus",
//   van = "van",
//   truck = "truck",
//   bike = "bike",
// }

// enum AutomobileBrand {
//   bmw = "bmw",
//   tesla = "tesla",
//   toyota = "toyota",
//   honda = "honda",
// }

// enum AutomobileColor {
//   white = "white",
//   black = "black",
//   blue = "blue",
//   red = "red",
//   green = "green",
// }
// interface Automobile<Type, Brand, Color> {
//   type: Type;
//   brand: Brand;
//   color: Color[];
//   description: string;
// }
// // use all Generics enums
// const bmw: Automobile<AutomobileTypes, AutomobileBrand, AutomobileColor> = {
//   type: AutomobileTypes.car,
//   brand: AutomobileBrand.bmw,
//   color: [AutomobileColor.white, AutomobileColor.black],
//   description: "This is BMW",
// };
// // use all Generics string
// const tesla: Automobile<string, string, string> = {
//   type: "car",
//   brand: "tesla",
//   color: ["white", "black"],
//   description: "This is tesla",
// };
// // use some Generics enums somes other data type
// const toyota: Automobile<string, AutomobileBrand, number> = {
//   type: "car",
//   brand: AutomobileBrand.toyota,
//   color: [434, 56],
//   description: "This is toyota",
// };
// console.log(bmw);
// console.log(tesla);
// console.log(toyota);

// // Using interface with classess and
// // implementing Multiple Interface
// enum AutomobileTypes {
//   car = "car",
//   bus = "bus",
//   van = "van",
//   truck = "truck",
//   bike = "bike",
// }

// enum AutomobileBrand {
//   bmw = "bmw",
//   tesla = "tesla",
//   toyota = "toyota",
//   honda = "honda",
// }

// enum AutomobileColor {
//   white = "white",
//   black = "black",
//   blue = "blue",
//   red = "red",
//   green = "green",
// }
// interface Automobile<Type, Brand, Color> {
//   type: Type;
//   brand: Brand;
//   color: Color[];
//   description: string;
// }
// interface commercialVehicle {
//   capacity: string;
//   licenseRenewalDate: Date;
// }

// class Car
//   implements
//     Automobile<string, AutomobileBrand, AutomobileColor>,
//     // adding 'commercialVehicle' like other implementing
//     commercialVehicle
// {
//   public type: string = "car";
//   constructor(
//     public brand: AutomobileBrand,
//     public color: AutomobileColor[],
//     public description: string,
//     public capacity: string,
//     public licenseRenewalDate: Date
//   ) {}
// }

// const bmw: Car = new Car(
//   AutomobileBrand.bmw,
//   [AutomobileColor.black, AutomobileColor.white],
//   "This is BMW",
//   "15",
//   new Date()
// );
// console.log(bmw);
// // you can use multiple class using the same Interface
// // you can use Access modifier in interface

// // Declaration Merging interface
// // when you create two interface the same name they property was emerged
// // to the first interface

// interface IUser {
//   name: string;
//   age: number;
// }
// interface IUser {
//   phone: number;
// }
// class user implements IUser {
//   constructor(public name: string, public age: number, public phone: number) {}
// }

// // the diference b/n type and interface
// type User = {
//   name: string;
// };
// type AdminUser = {
//   isAdmin: boolean;
// };

// // Intersection type
// const userAndAdmin: User & AdminUser = {
//   name: "bahr",
//   isAdmin: true,
// };

// // Union type
// const userOrAdmin: User | AdminUser = {
//   name: "Hamza", //you can one of the other
// };

// // Tuple
// type ResponseTuple = [string, number];

// //duplication was invalid in type but valid in interface
// interface Person {
//   name: string;
// }
// interface Person {
//   lastName: string;
// }

// interface Name {
//   name: string;
// }
// interface lastName {
//   lastName: string;
// }
// // to interface
// interface Person extends Name, lastName {}

// // to class
// class Person implements Name, lastName {
//   constructor(public name: string, public lastName: string) {}
// }

// const person: Person = new Person("Hamza", "muhammed");

// // d/n b/n a abstract class and an interface

// abstract class Person {
//   public abstract name: string;
//   public abstract email: string;
//   public abstract phone: number;

//   public greeting() {
//     console.log(`Hello ${this.name}`);
//   }
//   static nameClass() {
//     console.log("this is Abstrace class");
//   }
// }
// class RegisterPerson extends Person {
//   constructor(public name: string, public email: string, public phone: number) {
//     super();
//   }
// }

// const person: RegisterPerson = new RegisterPerson("hg", "kjh", 43);

// person.greeting();
// Person.nameClass();

// // interface
// interface User {
//   name: string;
//   email: string;
//   phone: number;
// }
// interface Greeting {
//   greeting: () => void;
// }
// class RegisterUser implements User, Greeting {
//   constructor(
//     public name: string,
//     public email: string,
//     public phone: number
//   ) {}
//   public greeting() {
//     console.log(`Hello ${this.name}`);
//   }
//   // can not use static method in interface
// }

// const user: RegisterUser = new RegisterUser("hg", "kjh", 43);
// user.greeting();

// // started class
// // The Typescript Compiler to
// // ---
// // exclude
// // -excluding or stop compiling the ts file-
// // in tsconfig.json '"exclude":["name.ts", node_modules]'
// // -"*.exclude.ts" ==> means all file name that have-
// // name.exclude.ts add to exclude(do not compile it)
// // -"**/*.exclude.ts" means any directri or subdirectir-
// // do not compile it

// // include
// // -in include directry only complie that are mention in-
// // -include array  you can write folder or files in array

// // rootDir and outDir
// // -use to file structure in the compiled process
// // -rootDir: the main file ts before compile
// // -rootDir: the compiled file js

// // Target in compilation
// // -you must choose with version is use for my project-
// // eg for react the target version is es5 and for other like that
// // use github repositery for more info

