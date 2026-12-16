export type ApiResponse<T = undefined> =
    | ({ success: true } & (T extends undefined ? object : { data: T }))
    | { success: false; message: string; error?: readonly unknown[] };

export function successResponse<T>(data: T): { success: true; data: T } {
    return { success: true, data };
}
