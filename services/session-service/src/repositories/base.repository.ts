import { db } from "@/config/db";
import { Transaction } from "@/database/types";
import { IBaseRepository } from "@/interfaces/baseRepo.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { eq } from "drizzle-orm";
import { AnyPgColumn } from "drizzle-orm/pg-core";
import { PgTable } from "drizzle-orm/pg-core";

export abstract class BaseRepository<
    TTable extends PgTable,
    TCreate extends TTable["$inferInsert"],
    TUpdate extends Partial<TTable["$inferInsert"]>,
    TId = string,
> implements IBaseRepository<TTable["$inferSelect"], TCreate, TUpdate, TId> {
    constructor(
        protected readonly table: TTable,
        protected readonly idClm: AnyPgColumn,
    ) {}

    protected getClient(tx?: Transaction) {
        return tx ?? db;
    }

    async create(
        data: TCreate,
        tx?: Transaction,
    ): Promise<TTable["$inferSelect"]> {
        const [row] = await this.getClient(tx)
            .insert(this.table as PgTable)
            .values(data)
            .returning();

        if (!row) {
            throw new AppError(
                StatusCode.InternalServerError,
                "Database crashed",
            );
        }

        return row;
    }

    async findById(id: TId): Promise<TTable["$inferSelect"] | null> {
        const rows = await db
            .select()
            .from(this.table as PgTable)
            .where(eq(this.idClm, id))
            .limit(1);

        return (rows[0] as TTable["$inferSelect"] | undefined) ?? null;
    }

    async update(
        id: TId,
        data: TUpdate,
        tx?: Transaction,
    ): Promise<TTable["$inferSelect"] | null> {
        const [row] = await this.getClient(tx)
            .update(this.table as PgTable)
            .set(data)
            .where(eq(this.idClm, id))
            .returning();

        return (row as TTable["$inferSelect"] | undefined) ?? null;
    }

    async delete(id: TId, tx?: Transaction): Promise<boolean> {
        const rows = await this.getClient(tx)
            .delete(this.table as PgTable)
            .where(eq(this.idClm, id))
            .returning({ id: this.idClm });

        return rows.length > 0;
    }
}
