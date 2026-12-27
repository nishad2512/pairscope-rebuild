import "dotenv/config";
import "./telemetry";
import { createHmac } from "node:crypto";
import { StatusCode } from "./utils/StatusEnum";
import errHandler from "./middlewares/err-handler";
import express, { Request } from "express";
import { createServer } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";
import rateLimit from "express-rate-limit";
import { optionalAuth, requireRegister, verifyUser } from "./middlewares/auth.middleware";
import requestLogger from "./middlewares/request-logger";

const userServiceUrl = process.env.USER_SERVICE_URL ?? "http://localhost:3001";

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);

app.use(requestLogger);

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
        on: {
            proxyReq: (proxyReq) => {
                proxyReq.removeHeader("x-user-payload");
                proxyReq.removeHeader("x-gateway-timestamp");
                proxyReq.removeHeader("x-gateway-signature");
            },
        },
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
                proxyReq.removeHeader("x-gateway-timestamp");
                proxyReq.removeHeader("x-gateway-signature");
                proxyReq.removeHeader("authorization");
                if (req.user) {
                    const payload = JSON.stringify(req.user);
                    const timestamp = Date.now().toString();
                    const url = req.url.replace(/^\/api/, "");
                    const signature = createHmac(
                        "sha256",
                        process.env.ACCESS_SECRET!,
                    )
                        .update(
                            `gateway-request\n${timestamp}\n${req.method}\n${url}\n${payload}`,
                        )
                        .digest("hex");
                    proxyReq.setHeader("x-user-payload", payload);
                    proxyReq.setHeader("x-gateway-timestamp", timestamp);
                    proxyReq.setHeader("x-gateway-signature", signature);
                }
            },
        },
    }),
);

app.use("/api/sessions/join", optionalAuth);

app.use(
    createProxyMiddleware({
        target: process.env.SESSOIN_SERVICE_URL ?? "http://session-service:3002",
        pathFilter: "/api/sessions/join",
        changeOrigin: true,
        pathRewrite: { "^/api": "" },
        proxyTimeout: 10_000,
        timeout: 10_000,
        on: {
            proxyReq: (proxyReq, req: Request, _res) => {
                proxyReq.removeHeader("x-user-payload");
                proxyReq.removeHeader("x-gateway-timestamp");
                proxyReq.removeHeader("x-gateway-signature");
                proxyReq.removeHeader("authorization");
                if (req.user) {
                    const payload = JSON.stringify(req.user);
                    const timestamp = Date.now().toString();
                    const url = req.url.replace(/^\/api/, "");
                    const signature = createHmac(
                        "sha256",
                        process.env.ACCESS_SECRET!,
                    )
                        .update(
                            `gateway-request\n${timestamp}\n${req.method}\n${url}\n${payload}`,
                        )
                        .digest("hex");
                    proxyReq.setHeader("x-user-payload", payload);
                    proxyReq.setHeader("x-gateway-timestamp", timestamp);
                    proxyReq.setHeader("x-gateway-signature", signature);
                }
            },
        }
    })
)

app.use("/api/sessions", verifyUser, requireRegister);

app.use(
    createProxyMiddleware({
        target: process.env.SESSOIN_SERVICE_URL ?? "http://session-service:3002",
        pathFilter: "/api/sessions",
        changeOrigin: true,
        pathRewrite: { "^/api": "" },
        proxyTimeout: 10_000,
        timeout: 10_000,
        on: {
            proxyReq: (proxyReq, req: Request, _res) => {
                proxyReq.removeHeader("x-user-payload");
                proxyReq.removeHeader("x-gateway-timestamp");
                proxyReq.removeHeader("x-gateway-signature");
                proxyReq.removeHeader("authorization");
                if (req.user) {
                    const payload = JSON.stringify(req.user);
                    const timestamp = Date.now().toString();
                    const url = req.url.replace(/^\/api/, "");
                    const signature = createHmac(
                        "sha256",
                        process.env.ACCESS_SECRET!,
                    )
                        .update(
                            `gateway-request\n${timestamp}\n${req.method}\n${url}\n${payload}`,
                        )
                        .digest("hex");
                    proxyReq.setHeader("x-user-payload", payload);
                    proxyReq.setHeader("x-gateway-timestamp", timestamp);
                    proxyReq.setHeader("x-gateway-signature", signature);
                }
            },
        },
    }),
);

app.use("/api/organizations", verifyUser, requireRegister);

app.use(
    createProxyMiddleware({
        target: process.env.ORG_SERVICE_URL ?? "http://org-service:3003",
        pathFilter: "/api/organizations",
        changeOrigin: true,
        pathRewrite: { "^/api": "" },
        proxyTimeout: 10_000,
        timeout: 10_000,
        on: {
            proxyReq: (proxyReq, req: Request, _res) => {
                proxyReq.removeHeader("x-user-payload");
                proxyReq.removeHeader("x-gateway-timestamp");
                proxyReq.removeHeader("x-gateway-signature");
                proxyReq.removeHeader("authorization");
                if (req.user) {
                    const payload = JSON.stringify(req.user);
                    const timestamp = Date.now().toString();
                    const url = req.url.replace(/^\/api/, "");
                    const signature = createHmac(
                        "sha256",
                        process.env.ACCESS_SECRET!,
                    )
                        .update(
                            `gateway-request\n${timestamp}\n${req.method}\n${url}\n${payload}`,
                        )
                        .digest("hex");
                    proxyReq.setHeader("x-user-payload", payload);
                    proxyReq.setHeader("x-gateway-timestamp", timestamp);
                    proxyReq.setHeader("x-gateway-signature", signature);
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
