import { db } from "@/config/db";
import { Transaction } from "./types";

export async function withTransaction<T>(
    callback: (tx: Transaction) => Promise<T>,
): Promise<T> {
    return await db.transaction(async (tx) => {
        return await callback(tx);
    });
}
