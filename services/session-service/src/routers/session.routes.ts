import "@/utils/container";
import type { ISessionController } from "@/interfaces/session.interface";
import { Router } from "express";
import { container } from "tsyringe";

const router = Router();
const controller = container.resolve<ISessionController>("ISessionController");

router
    .route("/")
    .get(controller.sessionByUser.bind(controller))
    .post(controller.create.bind(controller));

export default router;
