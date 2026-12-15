export interface IBaseRepository<TEntity, TCreate, TUpdate, TId = string> {
    findById(id: TId): Promise<TEntity | null>;
    create(data: TCreate): Promise<TEntity>;
    update(id: TId, data: TUpdate): Promise<TEntity | null>;
    delete(id: TId): Promise<boolean>;
}
