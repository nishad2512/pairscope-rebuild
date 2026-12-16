import "@/utils/container";
import { Router } from "express";
import { container } from "tsyringe";
import type { IOrganizationController } from "@/interfaces/organization.interface";
import { getUser } from "@/middlewares/auth.middleware";
import validate from "@/middlewares/validation";
import { orgTokens } from "@/utils/injection-tokens";
import {
	createOrgSchema,
	updateOrgSchema,
} from "@/validators/organization.validator";

const router = Router();
const controller = container.resolve<IOrganizationController>(
	orgTokens.organizationController,
);

router.use(getUser);
router
	.route("/")
	.get(controller.organizationsByUser.bind(controller))
	.post(validate(createOrgSchema), controller.create.bind(controller));
router
	.route("/:orgId")
	.get(controller.organization.bind(controller))
	.patch(validate(updateOrgSchema), controller.update.bind(controller))
	.delete(controller.delete.bind(controller));

export default router;
