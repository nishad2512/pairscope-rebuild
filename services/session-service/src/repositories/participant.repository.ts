import { participants } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
    IParticipantRepository,
    ParticipantInsert,
    ParticipantUpdate,
} from "@/interfaces/participant.interface";

export class ParticipantRepository
    extends BaseRepository<
        typeof participants,
        ParticipantInsert,
        ParticipantUpdate
    >
    implements IParticipantRepository
{
    constructor() {
        super(participants, participants.id);
    }
}
