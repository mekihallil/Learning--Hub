import request from "supertest";
import buildApp from "../../app";
import UserRepo from "../../repos/userRepo";
import Context from "../context";

let context;
beforeAll(async () => {
  context = await Context.build();
});

afterAll(() => {
  return context.close();
});

it("create a user", async () => {
  const staringCount = await UserRepo.count();

  await request(buildApp())
    .post("/users")
    .send({ username: "test user", bio: "test bio" })
    .expect(200);

  const finishCount = await UserRepo.count();
  expect(finishCount - staringCount).toEqual(1);
});
