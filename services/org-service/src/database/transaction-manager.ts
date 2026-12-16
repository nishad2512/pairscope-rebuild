import { db } from "@/config/db";
import type { Transaction } from "./types";

export function withTransaction<T>(
	run: (tx: Transaction) => Promise<T>,
): Promise<T> {
	return db.transaction(run);
}
