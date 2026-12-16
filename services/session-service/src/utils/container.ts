import { SessionController } from "@/controllers/session.controller";
import { ISessionController } from "@/interfaces/session.interface";
import { container } from "tsyringe";

container.registerSingleton<ISessionController>("ISessionController", SessionController)