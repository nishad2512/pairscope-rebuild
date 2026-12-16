import { organizations } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Organization = typeof organizations.$inferSelect;
export type OrganizationInsert = typeof organizations.$inferInsert;
export type OrganizationUpdate = Partial<typeof organizations.$inferInsert>;

export interface IOrganizationRepository extends IBaseRepository<
    Organization,
    OrganizationInsert,
    OrganizationUpdate
> {}
