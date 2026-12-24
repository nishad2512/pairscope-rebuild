import {
    IOutboxRepository,
    OutboxInsert,
    OutboxUpdate,
} from "@/interfaces/outbox.interface";
import { BaseRepository } from "./base.repository";
import { outboxes } from "@/database/models";

export class OutboxRepository
    extends BaseRepository<typeof outboxes, OutboxInsert, OutboxUpdate>
    implements IOutboxRepository
{
    constructor() {
        super(outboxes, outboxes.id);
    }
}
