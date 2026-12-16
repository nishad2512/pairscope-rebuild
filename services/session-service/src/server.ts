import "dotenv/config";
import "reflect-metadata";
import express from "express";
import errHandler from "@/middlewares/err-handler";
import sessionRoutes from "@/routers/session.routes";
import { StatusCode } from "@/utils/StatusEnum";
import { errorResponse } from "@/mappers/response.mapper";

const app = express();
const port = process.env.PORT || 3002;

app.use(express.json());
app.use("/sessions", sessionRoutes);
app.use((_req, res) => {
    res.status(StatusCode.NotFound).json(errorResponse("Route not found"));
});
app.use(errHandler);

app.listen(port, () =>
    console.log(`Session service listening on port ${port}`),
);
