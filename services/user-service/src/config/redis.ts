import "dotenv/config";
import { createClient } from "redis";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

const client = createClient({
    url: process.env.REDIS_URL ?? "redis://localhost:6379",
    disableOfflineQueue: true,
    commandOptions: { timeout: 3000 },
    socket: { connectTimeout: 3000, reconnectStrategy: false },
});
client.on("error", () => console.error("Redis connection failed"));
let connection: Promise<unknown> | undefined;

export async function getRedis() {
    try {
        if (!client.isReady) {
            connection ??= client.connect().finally(() => {
                connection = undefined;
            });
            await connection;
        }
        return client;
    } catch {
        throw new AppError(
            StatusCode.ServiceUnavailable,
            "Authentication storage is unavailable",
        );
    }
}
