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

export interface IOrganizationService {
    create(
        dto: CreateOrgDTO,
        userId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: {
            organization: OrganizationResponse;
            membership: MembershipResponse;
        };
    }>;
    update(
        id: string,
        userId: string,
        dto: UpdateOrgDTO,
    ): Promise<OrganizationResponse>;
    findById(id: string, userId: string): Promise<OrganizationResponse>;
    delete(id: string, userId: string): Promise<boolean>;
    findByUser(userId: string): Promise<OrganizationResponse[]>;
}

export interface IOrganizationController {
    create(req: Request, res: Response): Promise<void>;
    update(req: Request, res: Response): Promise<void>;
    delete(req: Request, res: Response): Promise<void>;
    session(req: Request, res: Response): Promise<void>;
    sessionByUser(req: Request, res: Response): Promise<void>;
}
