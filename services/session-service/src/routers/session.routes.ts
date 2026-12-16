import { SessionController } from "@/controllers/session.controller";
import { Router } from "express";
import { container } from "tsyringe";

const router = Router();
const controller = container.resolve(SessionController);

router
    .route("/")
    .get(controller.sessionByUser.bind(controller))
    .post(controller.create.bind(controller));

export default router;
