import { memberships } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
    IMembershipRepository,
    MembershipInsert,
    MembershipUpdate,
} from "@/interfaces/membership.interface";

export class MembershipRepository
    extends BaseRepository<
        typeof memberships,
        MembershipInsert,
        MembershipUpdate
    >
    implements IMembershipRepository
{
    constructor() {
        super(memberships, memberships.id);
    }
}
