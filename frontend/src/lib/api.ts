import axios from "axios";
import type { AuthValues } from "../validators/auth.validator";

export interface User {
    displayName: string;
    email: string;
    role: "admin" | "user" | null;
    tier: string | null;
}

export interface AdminUser extends User {
    id: string;
    isBlocked: boolean;
}

const apiBaseUrl = "/api/v1";
export const api = axios.create({ baseURL: apiBaseUrl, withCredentials: true });
export const guestApi = axios.create({ baseURL: apiBaseUrl });
const sessionApi = axios.create({ baseURL: apiBaseUrl, withCredentials: true });
const invalidCredentials = "Invalid email or password";
let accessToken: string | undefined;
let refreshRequest: Promise<void> | undefined;

function restoreSession() {
    refreshRequest ??= sessionApi
        .post<{ accessToken: string }>("/auth/refresh")
        .then(({ data }) => {
            accessToken = data.accessToken;
        })
        .finally(() => {
            refreshRequest = undefined;
        });
    return refreshRequest;
}

api.interceptors.request.use((config) => {
    if (accessToken)
        config.headers.set("Authorization", `Bearer ${accessToken}`);
    return config;
});

api.interceptors.response.use(undefined, async (error: unknown) => {
    if (
        !axios.isAxiosError(error) ||
        error.response?.status !== 401 ||
        !error.config
    )
        throw error;
    const config = error.config as typeof error.config & { retried?: boolean };
    if (config.retried) throw error;
    try {
        if (
            !accessToken ||
            config.headers.get("Authorization") === `Bearer ${accessToken}`
        )
            await restoreSession();
    } catch (failure) {
        if (
            axios.isAxiosError(failure) &&
            [401, 403].includes(failure.response?.status ?? 0)
        ) {
            accessToken = undefined;
            window.dispatchEvent(new Event("pairscope:session-ended"));
        }
        throw failure;
    }
    config.retried = true;
    return api.request(config);
});

export const authApi = {
    async authenticate(
        mode: "login" | "signup",
        values: AuthValues,
        admin = false,
    ) {
        const { data } = await sessionApi
            .post<{
                user: User;
                accessToken: string;
            }>(`/auth/${mode}`, values)
            .catch((error: unknown) => {
                if (
                    mode === "login" &&
                    axios.isAxiosError(error) &&
                    error.response?.status === 401
                ) {
                    throw new Error(invalidCredentials);
                }
                throw error;
            });
        if (mode === "login" && (data.user.role === "admin") !== admin) {
            accessToken = undefined;
            window.dispatchEvent(new Event("pairscope:session-ended"));
            try {
                await sessionApi.post("/user/logout", undefined, {
                    headers: { Authorization: `Bearer ${data.accessToken}` },
                });
            } catch {
                sessionStorage.setItem("pairscope:rejected-sign-in", "true");
            }
            throw new Error(invalidCredentials);
        }
        sessionStorage.removeItem("pairscope:rejected-sign-in");
        accessToken = data.accessToken;
        return data.user;
    },
    async profile() {
        if (sessionStorage.getItem("pairscope:rejected-sign-in")) {
            throw new Error("Sign in again using the correct page.");
        }
        const { data } = await api.get<{ user: User }>("/user/me");
        return data.user;
    },
    async logout() {
        await api.post("/user/logout");
        accessToken = undefined;
    },
};

export const adminApi = {
    async list(offset: number, limit: number, signal?: AbortSignal) {
        const { data } = await api.get<{ users: AdminUser[] }>("/admin/users", {
            params: { offset, limit },
            signal,
        });
        return data.users;
    },
    async setBlocked(id: string, isBlocked: boolean) {
        const { data } = await api.patch<{ user: AdminUser }>(
            `/admin/users/${id}/status`,
            { isBlocked },
        );
        return data.user;
    },
    async revoke(id: string) {
        await api.post(`/admin/users/${id}/revoke-tokens`);
    },
};

export function errorMessage(error: unknown) {
    if (axios.isAxiosError(error)) {
        return (
            error.response?.data?.errors?.[0]?.message ??
            error.response?.data?.error?.[0]?.message ??
            error.response?.data?.message ??
            "Could not reach PairScope. Try again."
        );
    }
    return error instanceof Error
        ? error.message
        : "Something went wrong. Try again.";
}

export function currentUserId(): string | undefined {
    try {
        const payload = accessToken?.split(".")[1];
        if (!payload) return undefined;
        const { userId } = JSON.parse(
            atob(payload.replaceAll("-", "+").replaceAll("_", "/")),
        );
        return typeof userId === "string" ? userId : undefined;
    } catch {
        return undefined;
    }
}
