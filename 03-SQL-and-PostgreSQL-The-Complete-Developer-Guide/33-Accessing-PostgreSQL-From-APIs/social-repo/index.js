import app from "./src/app";
import pool from "./src/pool";

pool
  .connect({
    host: "localhost",
    port: 5433,
    database: socialnetwork,
    user: "postgres",
    password: "susa",
  })
  .then(() => {
    app().listen(3005, () => {
      console.log("Listening on port 3005");
    });
  })
  .catch((error) => console.error(error));
 