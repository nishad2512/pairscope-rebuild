import "dotenv/config";
import "reflect-metadata";
import express from "express";
import errHandler from "@/middlewares/err-handler";
import sessionRoutes from "@/routers/session.routes";
import { StatusCode } from "@/utils/StatusEnum";
import type { ApiResponse } from "@/models/response.model";

const app = express();
const port = process.env.PORT || 3002;

app.use(express.json());
app.use("/sessions", sessionRoutes);
app.use((_req, res) => {
    res.status(StatusCode.NotFound).json({
        success: false,
        message: "Route not found",
    } satisfies ApiResponse);
});
app.use(errHandler);

app.listen(port, () => console.log(`Session service listening on port ${port}`));
