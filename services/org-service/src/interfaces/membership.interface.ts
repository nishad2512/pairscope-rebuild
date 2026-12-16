import { memberships } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Membership = typeof memberships.$inferSelect;
export type MembershipInsert = typeof memberships.$inferInsert;
export type MembershipUpdate = Partial<typeof memberships.$inferInsert>;

export interface IMembershipRepository
	extends IBaseRepository<Membership, MembershipInsert, MembershipUpdate> {
	hasActiveMember(orgId: string, userId: string): Promise<boolean>;
}
