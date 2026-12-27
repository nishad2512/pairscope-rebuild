import { getUser } from "@/middlewares/auth.middleware";
import validate from "@/middlewares/validation";
import {
    createSessionSchema,
    updateSessionSchema,
} from "@/validators/session.validator";
import { createInvitationSchema } from "@/validators/invitation.validator";
import "@/utils/container";
import type { ISessionController } from "@/interfaces/session.interface";
import { Router } from "express";
import { container } from "tsyringe";
import { IInvitationController } from "@/interfaces/invitation.interface";

const router = Router();
const controller = container.resolve<ISessionController>("ISessionController");
const inviteController = container.resolve<IInvitationController>(
    "IInvitationController",
);

router.use(getUser);

router
    .route("/")
    .get(controller.sessionByUser.bind(controller))
    .post(validate(createSessionSchema), controller.create.bind(controller));

router
    .route("/:sessionId")
    .get(controller.session.bind(controller))
    .patch(validate(updateSessionSchema), controller.update.bind(controller))
    .delete(controller.delete.bind(controller));

router
    .route("/:sessionId/invitations")
    .post(
        validate(createInvitationSchema),
        inviteController.create.bind(inviteController),
    );

export default router;
