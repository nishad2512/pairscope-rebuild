export interface AccessPayload {
    userId: string;
    role?: string;
    tokenVersion?: number;
    jti?: string;
    authEpoch?: string;
    sessionId?: string;
    iat?: number;
    exp?: number;
}
export interface ITokenRepository {
    getState(payload: AccessPayload): Promise<(string | null)[]>;
}
