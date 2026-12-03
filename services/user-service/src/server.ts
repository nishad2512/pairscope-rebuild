import { StatusCode } from "./utils/StatusEnum";
import errHandler from "./middlewares/err-handler";
import express from "express";
import "reflect-metadata";
import "./utils/container";
import cookieParser from "cookie-parser";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import path from "node:path";
import { existsSync } from "node:fs";
import { container } from "tsyringe";
import { GrpcController } from "./controllers/grpc.controller";
import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";
import userRoutes from "./routes/user.routes";

const app = express();
const PORT = process.env.PORT || 3001;
const GRPC_PORT = process.env.GRPC_PORT || 50051;

const packageDefinition = protoLoader.loadSync(
    existsSync(path.join(process.cwd(), "proto/user.proto"))
        ? path.join(process.cwd(), "proto/user.proto")
        : path.resolve(__dirname, "../../../proto/user.proto"),
    {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
    },
);
const userPackage = grpc.loadPackageDefinition(packageDefinition);
const user = userPackage["user"] as grpc.GrpcObject;
const userService = user["UserService"] as grpc.ServiceClientConstructor;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/admin", adminRoutes);

app.use((_req, res) =>
    res
        .status(StatusCode.NotFound)
        .json({ success: false, message: "Route not found" }),
);
app.use(errHandler);

function startServer() {
    app.listen(PORT, () => {
        console.log(`Auth [rest] is running on port ${PORT}`);
    });

    const grpcServer = new grpc.Server();
    const grpcController = container.resolve(GrpcController);

    grpcServer.addService(userService.service, {
        GetUserProfiles: grpcController.getUserProfiles.bind(grpcController),
        GetUserData: grpcController.getUserData.bind(grpcController),
        SetGuestUser: grpcController.setGuestUser.bind(grpcController),
    });

    grpcServer.bindAsync(
        `0.0.0.0:${GRPC_PORT}`,
        grpc.ServerCredentials.createInsecure(),
        (error, port) => {
            if (error) throw error;
            console.log(`Auth [grpc] is running on port ${port}`);
        },
    );
}

startServer();
