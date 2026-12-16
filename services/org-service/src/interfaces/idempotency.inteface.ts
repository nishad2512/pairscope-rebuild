import type { Transaction } from "@/database/types";
import { idempotencyKeys } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Idempotency = typeof idempotencyKeys.$inferSelect;
export type IdempotencyInsert = typeof idempotencyKeys.$inferInsert;
export type IdempotencyUpdate = Partial<typeof idempotencyKeys.$inferInsert>;

export interface IIdempotencyRepository
	extends IBaseRepository<Idempotency, IdempotencyInsert, IdempotencyUpdate> {
	claim(data: IdempotencyInsert, tx: Transaction): Promise<Idempotency | null>;
	findByKey(
		key: string,
		userId: string,
		operation: string,
		tx?: Transaction,
	): Promise<Idempotency | null>;
}
