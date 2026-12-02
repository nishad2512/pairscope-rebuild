import { StatusCode } from "./utils/StatusEnum";
import errHandler from "./middlewares/err-handler";
import "dotenv/config";
import express, { Request } from "express";
import { createServer } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";
import rateLimit from "express-rate-limit";
import {
    requireRegister,
    verifyUser,
} from "./middlewares/auth.middleware";
import morgan from "morgan";

const userServiceUrl = process.env.USER_SERVICE_URL ?? "http://localhost:3001";
const targetUrl = new URL(userServiceUrl);
if (!["http:", "https:"].includes(targetUrl.protocol)) {
    throw new Error("USER_SERVICE_URL must use HTTP or HTTPS");
}

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);

app.use(morgan("dev"));

app.use(
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 100,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        handler: (_req, res) =>
            res.status(StatusCode.TooManyRequests).json({
                success: false,
                message: "Too many requests. Please try again later.",
            }),
    }),
);

app.use(
    createProxyMiddleware({
        target: userServiceUrl,
        pathFilter: "/api/auth/**",
        changeOrigin: true,
        pathRewrite: { "^/api": "" },
        proxyTimeout: 10_000,
        timeout: 10_000,
    }),
);

app.use(["/api/user", "/api/admin"], verifyUser, requireRegister);

app.use(
    createProxyMiddleware({
        target: userServiceUrl,
        pathFilter: ["/api/user/**", "/api/admin/**"],
        changeOrigin: true,
        pathRewrite: { "^/api": "" },
        proxyTimeout: 10_000,
        timeout: 10_000,
        on: {
            proxyReq: (proxyReq, req: Request, _res) => {
                proxyReq.removeHeader("x-user-payload");

                if (req.user) {
                    proxyReq.setHeader(
                        "x-user-payload",
                        JSON.stringify(req.user),
                    );
                }
            },
        },
    }),
);

app.use((_req, res) =>
    res
        .status(StatusCode.NotFound)
        .json({ success: false, message: "Route not found" }),
);
app.use(errHandler);

httpServer.listen(PORT, () => {
    console.log(`Api Gateway running on port ${PORT}`);
});
