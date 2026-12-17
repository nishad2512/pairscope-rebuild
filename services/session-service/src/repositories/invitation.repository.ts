import { invitations } from "@/database/models/invitation.model";
import type {
    IInvitationRepository,
    InvitationInsert,
    InvitationUpdate,
} from "@/interfaces/invitation.interface";
import { BaseRepository } from "./base.repository";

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
