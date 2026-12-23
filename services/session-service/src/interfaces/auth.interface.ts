export interface IAuthUser {
    id: string;
    displayName: string;
    email: string;
}

export interface IUserService {
    getUserData(email: string): Promise<IAuthUser | null>;
    setGuestUser(
        partId: string,
        sessionId: string,
        role: string,
    ): Promise<{ token: string }>;
}
