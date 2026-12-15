import { db } from "@/config/db";
import { IBaseRepository } from "@/interfaces/baseRepo.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { eq } from "drizzle-orm";
import { AnyPgColumn } from "drizzle-orm/pg-core";
import { PgTable } from "drizzle-orm/pg-core";

export class BaseRepository<
    TTable extends PgTable,
    TCreate extends Partial<TTable["$inferInsert"]>,
    TUpdate extends Partial<TTable["$inferInsert"]>,
> implements IBaseRepository<TTable["$inferSelect"], TCreate, TUpdate> {
    constructor(
        protected readonly table: TTable,
        protected readonly idClm: AnyPgColumn,
    ) {}

    async create(data: TCreate): Promise<TTable["$inferSelect"]> {
        const [row] = await db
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

    async findById(id: string): Promise<TTable["$inferSelect"] | null> {
        const rows = await db
            .select()
            .from(this.table as PgTable)
            .where(eq(this.idClm, id))
            .limit(1);

        return (rows[0] as TTable["$inferSelect"] | undefined) ?? null;
    }

    async update(
        id: string,
        data: TUpdate,
    ): Promise<TTable["$inferSelect"] | null> {
        const [row] = await db
            .update(this.table as PgTable)
            .set(data)
            .where(eq(this.idClm, id))
            .returning();

        return (row as TTable["$inferSelect"] | undefined) ?? null;
    }

    async delete(id: string): Promise<boolean> {
        const rows = await db
            .delete(this.table as PgTable)
            .where(eq(this.idClm, id))
            .returning({ id: this.idClm });

        return rows.length > 0;
    }
}
