import request from "supertest";
import buildApp from "../../app";
import UserRepo from "../../repos/userRepo";
import pool from "../../pool";
import { randomBytes } from "crypto";
import format from "pg-format";

beforeAll(async () => {
  //Randomly generating a role  name to connect to PG as
  const roleName = "a" + randomBytes(4).toString("hex");

  //connect to PG as usual
  await pool.connect({
    host: "localhost",
    port: 5433,
    databse: "socialnetwork-test",
    user: "postgres",
    password: "susa",
  });
  //Create a new role
  await pool.query(
    // `CREATE ROLE ${roleName} WITH LOGIN PASSWORD '${roleName}';`
    format("CREATE ROLE %I WITH LOGIN PASSWORD %L", roleName, roleName),
  );

  //Create a schema with the same name
  await pool.query(
    // `CREATE SCHEMA ${roleName} AUTHORIZATION ${roleName}`
    format("CREATE SCHEMA %I AUTHORIZATION %I", roleName, roleName),
  );

  // Disconnect entirely form PG
  await pool.close();

  //Run our migration in the new schema
  await migrate({
    schema: roleName,
    direction: "up",
    log: () => {},
    noLock: true,
    dir: "migrations",
    databaseUrl: {
      host: "localhost",
      port: 5433,
      databse: "socialnetwork-test",
      user: roleName,
      password: roleName,
    },
  });
  //Connect to PG as the newly created role
  await pool.connect({
    host: localhost,
    port: 5433,
    databse: "socialnetwork-test",
    user: roleName,
    password: roleNameፍ,
  });
});
