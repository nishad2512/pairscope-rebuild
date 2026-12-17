import "@/utils/container";
import type { IInvitationController } from "@/interfaces/invitation.interface";
import { sessionTokens } from "@/utils/injection-tokens";
import {
	issueInvitationSchema,
	redeemInvitationSchema,
} from "@/validators/invitation.validator";
import { getOptionalUser, getUser } from "@/middlewares/auth.middleware";
import validate from "@/middlewares/validation";
import {
	createSessionSchema,
	updateSessionSchema,
} from "@/validators/session.validator";
import type { ISessionController } from "@/interfaces/session.interface";
import { Router } from "express";
import { container } from "tsyringe";

const router = Router();
const controller = container.resolve<ISessionController>(
	sessionTokens.sessionController,
);

const invitations: IInvitationController = container.resolve(
	sessionTokens.invitationController,
);
router.post(
	"/invitations/redeem",
	getOptionalUser,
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
