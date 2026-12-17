import type { invitations } from "@/database/models/invitation.model";
import type { IBaseRepository } from "./base.interface";

export type Invitation = typeof invitations.$inferSelect;
export type InvitationInsert = typeof invitations.$inferInsert;
export type InvitationUpdate = Partial<InvitationInsert>;

export interface IInvitationRepository extends IBaseRepository<
    Invitation,
    InvitationInsert,
    InvitationUpdate
> {}
