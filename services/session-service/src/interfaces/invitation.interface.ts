import { invitations } from "@/database/models/invitation.model";
import { IBaseRepository } from "@/interfaces/base.interface";

export type Invitation = typeof invitations.$inferSelect;
export type InvitationInsert = typeof invitations.$inferInsert;
export type InvitationUpdate = Partial<typeof invitations.$inferInsert>;

export interface IInvitationRepository extends IBaseRepository<
    Invitation,
    InvitationInsert,
    InvitationUpdate
> {}
