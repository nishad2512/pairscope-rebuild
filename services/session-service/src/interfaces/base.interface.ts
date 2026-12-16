import { Transaction } from "@/database/types";

export interface IBaseRepository<TEntity, TCreate, TUpdate, TId = string> {
    findById(id: TId): Promise<TEntity | null>;
    create(data: TCreate, tx?: Transaction): Promise<TEntity>;
    update(id: TId, data: TUpdate, tx?: Transaction): Promise<TEntity | null>;
    delete(id: TId, tx?: Transaction): Promise<boolean>;
}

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