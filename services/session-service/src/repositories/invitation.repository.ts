import { invitations } from "@/database/models/invitation.model";
import { BaseRepository } from "./base.repository";
import {
    IInvitationRepository,
    InvitationInsert,
    InvitationUpdate,
} from "@/interfaces/invitation.interface";

export class InvitationRepository
    extends BaseRepository<
        typeof invitations,
        InvitationInsert,
        InvitationUpdate
    >
    implements IInvitationRepository
{
    constructor() {
        super(invitations, invitations.id);
    }
}
