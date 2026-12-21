import request from "supertest";
import buildApp from "../../app";
import UserRepo from "../../repos/userRepo";
import pool from "../../pool";
import { randomBytes } from "crypto";

beforeAll(async () => {
    //Randomly generating a role name to connect to PG as
    const roleName = "a" + randomBytes(4).toString("hex");

  // Connect to PG as usual
  return await pool.connect({
    host: "localhost",
    port: 5433,
    database: "socialnetwork-test",
    user: "postgres",
    password: "susa",
  });

    //Create a new role
    await pool.query(`
      CREATE ROLE ${roleName} WITH LOGIN PASSWORD ${roleName};
      `);
    //Create a schema with the same name
    await pool.query(`
          CREATE
          `);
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
