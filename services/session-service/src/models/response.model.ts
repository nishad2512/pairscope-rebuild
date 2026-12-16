export interface SuccessResponse<T> {
    success: true;
    message: string;
    data: T;
    errors: null;
}

export interface ErrorResponse {
    success: false;
    message: string;
    data: null;
    errors: readonly unknown[] | null;
}

export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;
