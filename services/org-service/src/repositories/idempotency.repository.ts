import { idempotencyKeys } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
	IIdempotencyRepository,
	Idempotency,
	IdempotencyInsert,
	IdempotencyUpdate,
} from "@/interfaces/idempotency.inteface";
import type { Transaction } from "@/database/types";
import { and, eq, sql } from "drizzle-orm";

export class IdempotencyRepository
	extends BaseRepository<
		typeof idempotencyKeys,
		IdempotencyInsert,
		IdempotencyUpdate
	>
	implements IIdempotencyRepository
{
	constructor() {
		super(idempotencyKeys, idempotencyKeys.id);
	}

	async claim(
		data: IdempotencyInsert,
		tx: Transaction,
	): Promise<Idempotency | null> {
		const [row] = await tx
			.insert(idempotencyKeys)
			.values(data)
			.onConflictDoUpdate({
				target: [
					idempotencyKeys.userId,
					idempotencyKeys.operation,
					idempotencyKeys.key,
                ],
                set: {
                    requestHash: data.requestHash,
                    expiresAt: data.expiresAt,
                    statusCode: null,
                    responseBody: null,
                },
                setWhere: sql`${idempotencyKeys.expiresAt} <= (statement_timestamp() AT TIME ZONE 'UTC')`,
			})
			.returning();
		return row ?? null;
	}

	async findByKey(
		key: string,
		userId: string,
		operation: string,
		tx?: Transaction,
	): Promise<Idempotency | null> {
		const [row] = await this.getClient(tx)
			.select()
			.from(idempotencyKeys)
			.where(
				and(
					eq(idempotencyKeys.key, key),
					eq(idempotencyKeys.userId, userId),
					eq(idempotencyKeys.operation, operation),
				),
			)
			.limit(1);

		return row ?? null;
	}
}
