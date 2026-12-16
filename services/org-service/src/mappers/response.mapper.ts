import type { ErrorResponse, SuccessResponse } from "@/interfaces/response.interface"

export function successResponse<T>(
    message: string,
    data: T,
): SuccessResponse<T> {
    return { success: true, message, data, errors: null };
}

export function errorResponse(
    message: string,
    errors: readonly unknown[] | null = null,
): ErrorResponse {
    return { success: false, message, data: null, errors };
}
