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

export default router;
