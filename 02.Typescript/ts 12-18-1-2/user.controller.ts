import { injectable } from "inversify";

@injectable()
export class UserController {
  constructor() {}
  public getUser() {
    return {
      firstName: "first name",
      lastName: "last Name",
      email: "email@gmail.com",
    };
  }
}
