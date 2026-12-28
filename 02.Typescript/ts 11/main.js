// // The behavior of the Keyword

// const book = {
//   title: "The Title",
//   authors: ["Hamza", "Bahr", "Abdu"],
//   read() {
//     console.log(this);
//   },
//   auther() {
//     this.authors.forEach((author) => {
//       console.log(this.title, " - ", author);
//     });
//   },
// };

// book.auther();
// // output
// // The Title  -  Hamza
// // The Title  -  Bahr
// // The Title  -  Abdu

// // the difference Between have prototype and have no prototype

// // NO have Prototype
// function User(username, age) {
//   this.username = username;
//   this.age = age;

//   // This function is repeated for EVERY user
//   this.introduce = function () {
//     console.log(`My name is ${this.username}, and I am ${this.age} years old.`);
//   };

//   // This function is also repeated for EVERY user
//   this.getOlder = function () {
//     this.age++;
//     console.log(`${this.username} is now ${this.age}`);
//   };
// }

// // Create multiple users
// const u1 = new User("Hamza", 20);
// const u2 = new User("Aman", 22);
// const u3 = new User("Sara", 19);

// // u1:
// //   username: "Hamza"
// //   age: 20
// //   introduce -> function#1
// //   getOlder -> function#2

// // u2:
// //   username: "Aman"
// //   age: 22
// //   introduce -> function#3   // REPEATED!
// //   getOlder -> function#4   // REPEATED!

// // u3:
// //   username: "Sara"
// //   age: 19
// //   introduce -> function#5   // REPEATED!
// //   getOlder -> function#6   // REPEATED!

// // Have Prototype
// function User(username, age) {
//   this.username = username;
//   this.age = age;
// }

// // Only ONE function for all users
// User.prototype.introduce = function () {
//   console.log(`My name is ${this.username}, and I am ${this.age} years old.`);
// };

// // Only ONE function for all users
// User.prototype.getOlder = function () {
//   this.age++;
//   console.log(`${this.username} is now ${this.age}`);
// };

// // Create multiple users
// const u1 = new User("Hamza", 20);
// const u2 = new User("Aman", 22);
// const u3 = new User("Sara", 19);

// // User.prototype:
// //   introduce -> function#1
// //   getOlder   -> function#2

// // u1:
// //   username: "Hamza"
// //   age: 20
// //   // no function inside the object
// //   // uses User.prototype.introduce and getOlder

// // u2:
// //   username: "Aman"
// //   age: 22
// //   // uses User.prototype.introduce and getOlder

// // u3:
// //   username: "Sara"
// //   age: 19
// //   // uses User.prototype.introduce and getOlder

// // the constructor Functions
// class User {
//   constructor(name, email) {
//     this.name = name;
//     this.email = email;
//     this.points = 0;
//   }
//   login() {
//     console.log(this.name, "Has logged in");
//   }

//   logout() {
//     console.log(this.name, "Has logged out");
//   }
//   addPoint() {
//     this.points++;
//     console.log("Total Points", this.points);
//   }
// }

// const user = new User("Hamza", "hamza@gmail.com");

// user.addPoint();
// console.log(user);

// //js own constructor function

// function User(name, email) {
//   (this.name = name), (this.email = email), (this.pointers = 0);

//   this.login = () => {
//     console.log(this.name, "Has logged in");
//   };

//   this.logout = () => {
//     console.log(this.name, "Has logged out");
//   };
//   this.addPoint = () => {
//     this.points++;
//     console.log("Total Points", this.points);
//   };
// }

// const user = new User("Hamza", "hamza@gmail.com");
// user.addPoint();

// // understanding of Prototype, inheritance theory and-
// // inheriting user properties
// function Users(name, email) {
//   (this.name = name), (this.email = email), (this.pointers = 0);
// }

// Users.prototype.login = function () {
//   console.log(this.name, "Has logged in");
// };

// Users.prototype.logout = function () {
//   console.log(this.name, "Has logged out");
// };
// Users.prototype.addPoint = function () {
//   this.pointers++;
//   console.log("Total Points", this.pointers);
// };
// // inheriting to User
// function AdminUser(name, email, people) {
//   Users.apply(this, [name, email]);
//   this.people = people;
// }

// AdminUser.prototype = Object.create(Users.prototype);

// // inheriting prototype
// AdminUser.prototype.updatePeople = function (newNumber) {
//   this.people = newNumber;
// };

// const user = new Users("Hamza", "hamza@gmail.com");
// const admin = new AdminUser("Hamza2", "hamza2@gmail.com", 10);
// AdminUser.prototype.updatePeople = 20;

// user.addPoint();
// console.log(user);
// console.log(admin);

// Alternate Methods of Creating Objects
// and introdution to property Descriptors
// const book = {
//   title: "The title",
//   page: 200,
//   author: "Bahr",
// };

// // const book2 = new Object();
// // book2.title = "Book2 Title";
// // book2.page = 50;
// // book2.author = "Abdu";
// console.log(Object.getOwnPropertyDescriptors(book));

// // Define Property Methods
// // value:string
// // Writable:boolean;
// // enumerable: boolean;
// // configurable: boolean;

// const book = new Object();

// Object.defineProperty(book, "title", {
//   value: "The title",
//   writable: true, //can the value change or unchange
//   enumerable: true, // to hidden the value or print out
//   configurable: true, // can detele or change late
// });

// Object.defineProperty(book, "author", {
//   value: "title the book",
//   writable: true,
//   enumerable: true,
//   configurable: true,
// });
// book.author = "hamza";
// console.log(book);
