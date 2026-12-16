import { organizations } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
    IOrganizationRepository,
    OrganizationInsert,
    OrganizationUpdate,
} from "@/interfaces/organization.interface";

export class MembershipRepository
    extends BaseRepository<
        typeof organizations,
        OrganizationInsert,
        OrganizationUpdate
    >
    implements IOrganizationRepository
{
    constructor() {
        super(organizations, organizations.id);
    }
}
