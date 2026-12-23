import { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import { IInvitationService } from "@/interfaces/invitation.interface";
import { CreateInvitationDTO } from "@/validators/invitation.validator";
import { inject } from "tsyringe";

export class InventoryService implements IInvitationService {
    constructor(
        @inject("IInvitationRepository")
        private readonly repo: IIdempotencyRepository,
    ) {}

    async create(
        dto: CreateInvitationDTO,
        userId: string,
        sessionId: string,
    ): Promise<void> {}
}
