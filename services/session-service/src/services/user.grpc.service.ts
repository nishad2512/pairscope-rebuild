import { IUserService } from "@/interfaces/auth.interface";
import createGrpcClient from "@/config/grpc";
import { IAuthUser } from "@/interfaces/auth.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import * as grpc from "@grpc/grpc-js";
import { injectable } from "tsyringe";

const userClient = createGrpcClient(
    "proto/user.proto",
    "user.UserService",
    process.env.GRPC_USER_URL ?? "user-service:50051",
) as any;

@injectable()
export class UserService implements IUserService {
    getUserData(email: string): Promise<IAuthUser | null> {
        return new Promise((resolve, reject) => {
            userClient.GetUserData(
                { email },
                { deadline: new Date(Date.now() + 3000) },
                (error: grpc.ServiceError | null, user: IAuthUser) => {
                    if (error?.code === grpc.status.NOT_FOUND) {
                        resolve(null);
                    } else if (error) {
                        console.error(error);
                        reject(
                            new AppError(
                                StatusCode.ServiceUnavailable,
                                "User lookup is temporarily unavailable",
                            ),
                        );
                    } else {
                        resolve(user?.id ? user : null);
                    }
                },
            );
        });
    }

    setGuestUser(
        partId: string,
        sessionId: string,
        role: string,
    ): Promise<{ token: string }> {
        return new Promise((resolve, reject) => {
            userClient.SetGuestUser(
                { partId, sessionId, role },
                { deadline: new Date(Date.now() + 3000) },
                (error: grpc.ServiceError | null, data: { token: string }) => {
                    if (error || !data?.token) {
                        reject(
                            new AppError(
                                StatusCode.ServiceUnavailable,
                                "Guest access could not be created. Please try again.",
                            ),
                        );
                        return;
                    }
                    resolve(data);
                },
            );
        });
    }
}
