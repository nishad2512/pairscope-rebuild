import "dotenv/config";
import "reflect-metadata";
import express from "express";
import { errorResponse } from "@/mappers/response.mapper";
import errHandler from "@/middlewares/err-handler";
import requestLogger from "@/middlewares/request-logger";
import organizationRoutes from "@/routers/organization.routes";
import { StatusCode } from "@/utils/StatusEnum";

const app = express();
const port = process.env.PORT || 3003;

app.use(requestLogger);
app.use(express.json());
app.use("/organizations", organizationRoutes);

app.use((_req, res) => {
	res.status(StatusCode.NotFound).json(errorResponse("Route not found"));
});

app.use(errHandler);

app.listen(port, () =>
	console.log(`Organization service listening on port ${port}`),
);
