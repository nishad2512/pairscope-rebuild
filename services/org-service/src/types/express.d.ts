import { AccessPayload } from "@/interfaces/base.interface";

declare global {
	namespace Express {
		interface Request {
			user?: AccessPayload;
		}
	}
}
