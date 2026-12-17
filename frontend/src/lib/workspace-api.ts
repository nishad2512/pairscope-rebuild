import { api, guestApi } from "./api";
import type { SessionInput } from "../validators/session.validator";

interface Envelope<T> {
    data: T;
}

export interface PairSession {
    id: string;
    title: string;
    description: string | null;
    creatorId: string;
    orgId: string | null;
    sessionType: "INTERVIEW" | "COLLABORATION";
    language: string;
    status: string;
    scheduledAt: string | null;
    expiresAt: string | null;
    createdAt: string;
}

export interface SessionParticipant {
    id: string;
    userId: string | null;
    displayName: string;
    role: string;
    leftAt: string | null;
}

export interface PairSessionDetails extends PairSession {
    participants: SessionParticipant[];
}

export const sessionsApi = {
    async list(signal?: AbortSignal) {
        const { data } = await api.get<Envelope<PairSession[]>>("/sessions", {
            signal,
        });
        return data.data;
    },
    async listForOrganization(id: string, signal?: AbortSignal) {
        const { data } = await api.get<Envelope<PairSession[]>>(
            `/sessions/organizations/${id}`,
            { signal },
        );
        return data.data;
    },
    async detail(id: string, signal?: AbortSignal) {
        const { data } = await api.get<Envelope<PairSessionDetails>>(
            `/sessions/${id}`,
            { signal },
        );
        return data.data;
    },
    async invite(
        id: string,
        input: { recipientEmail: string; role: string; expiresAt: string },
    ) {
        await api.post(`/sessions/${id}/invitations`, input);
    },
    async create(input: SessionInput, key: string, orgId: string | null) {
        const { data } = await api.post<Envelope<{ session: PairSession }>>(
            "/sessions",
            { ...input, orgId },
            {
                headers: { "Idempotency-Key": key },
            },
        );
        return data.data.session;
    },
    async update(id: string, input: Partial<SessionInput>) {
        const { data } = await api.patch<Envelope<PairSession>>(
            `/sessions/${id}`,
            input,
        );
        return data.data;
    },
};

export const invitationsApi = {
    async redeem(token: string, displayName?: string) {
        const client = displayName === undefined ? api : guestApi;
        const { data } = await client.post<
            Envelope<{
                participant: SessionParticipant & { sessionId: string };
                accessToken: string | null;
            }>
        >("/sessions/invitations/redeem", { token, displayName });
        return data.data;
    },
    async guestSession(id: string, token: string, signal?: AbortSignal) {
        const { data } = await guestApi.get<Envelope<PairSession>>(
            `/sessions/${id}/guest`,
            { signal, headers: { Authorization: `Bearer ${token}` } },
        );
        return data.data;
    },
};

export interface Organization {
    id: string;
    name: string;
    slug: string;
    ownerId: string;
    tier: string | null;
}
export const organizationsApi = {
    async list(signal?: AbortSignal) {
        const { data } = await api.get<Envelope<Organization[]>>(
            "/organizations",
            {
                signal,
            },
        );
        return data.data;
    },
    async create(input: { name: string; slug: string }, key: string) {
        const { data } = await api.post<
            Envelope<{ organization: Organization }>
        >("/organizations", input, {
            headers: { "Idempotency-Key": key },
        });
        return data.data.organization;
    },
};
