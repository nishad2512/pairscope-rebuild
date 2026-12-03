import { Router } from "express";
import { container } from "tsyringe";
import { AdminController } from "@/controllers/admin.controller";
import { getUser, requireAdmin } from "@/middlewares/auth.middleware";

const router = Router();
const controller = container.resolve(AdminController);

router.use(getUser, requireAdmin);

router.get("/users", controller.list.bind(controller));
router.get("/users/:id", controller.get.bind(controller));
router.patch("/users/:id/status", controller.status.bind(controller));
router.post("/users/:id/revoke-tokens", controller.revoke.bind(controller));

export default router;
