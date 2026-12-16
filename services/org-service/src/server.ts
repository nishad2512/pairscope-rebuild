import "dotenv/config";
import "reflect-metadata";
import express from "express";
import organizationRoutes from "@/routers/organization.routes";
import requestLogger from "@/middlewares/request-logger";
import errHandler from "@/middlewares/err-handler";
import { StatusCode } from "@/utils/StatusEnum";
import { errorResponse } from "@/mappers/response.mapper";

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
