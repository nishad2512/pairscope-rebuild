import { type IInvitationController, InvitationController } from "@/controllers/invitation.controller";
import {
    issueInvitationSchema,
    redeemInvitationSchema,
} from "@/validators/invitation.validator";
import { getUser } from "@/middlewares/auth.middleware";
import validate from "@/middlewares/validation";
import {
    createSessionSchema,
    updateSessionSchema,
} from "@/validators/session.validator";
import "@/utils/container";
import type { ISessionController } from "@/interfaces/session.interface";
import { Router } from "express";
import { container } from "tsyringe";

const router = Router();
const controller = container.resolve<ISessionController>("ISessionController");

const invitations: IInvitationController = container.resolve(InvitationController);
router.post(
    "/invitations/redeem",
    validate(redeemInvitationSchema),
    invitations.redeem.bind(invitations),
);

router.get("/:sessionId/guest", invitations.guestSession.bind(invitations));

router.use(getUser);
router.get(
    "/organizations/:orgId",
    controller.sessionsByOrganization.bind(controller),
);
router.post(
    "/:sessionId/invitations",
    validate(issueInvitationSchema),
    invitations.issue.bind(invitations),
);

router
    .route("/")
    .get(controller.sessionByUser.bind(controller))
    .post(validate(createSessionSchema), controller.create.bind(controller));

router
    .route("/:sessionId")
    .get(controller.session.bind(controller))
    .patch(validate(updateSessionSchema), controller.update.bind(controller))
    .delete(controller.delete.bind(controller));

export default router;
