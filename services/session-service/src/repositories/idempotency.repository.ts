import { idempotencyKeys } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
    IIdempotencyRepository,
    IdempotencyInsert,
    IdempotencyUpdate,
} from "@/interfaces/idempotency.inteface";

export class Idempotency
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
}
