import { idempotencyKeys } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
    IIdempotencyRepository,
    Idempotency,
    IdempotencyInsert,
    IdempotencyUpdate,
} from "@/interfaces/idempotency.inteface";
import { db } from "@/config/db";
import { and, eq } from "drizzle-orm";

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

    async findByKey(
        key: string,
        userId: string,
        operation: string,
    ): Promise<Idempotency | null> {
        const [row] = await db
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
