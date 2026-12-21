import request from "supertest";
import buildApp from "../../app";
import UserRepo from "../../repos/userRepo";
import pool from "../../pool";

beforeAll(() => {
  return pool.connect({
    host: "localhost",
    port: 5433,
    database: "socialnetwork-test",
    user: "postgres",
    password: "susa",
  });
});

afterAll(() => {
  return pool.close();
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
