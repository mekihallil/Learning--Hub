import express from "express";
import userRouter from "./routes/users.js";

module.export = ()=>{
    const app = express();

    app.use(express.json());
    app.use(userRouter);

    return app;

}