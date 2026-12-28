import { api } from "./api";
import type { SessionInput } from "../validators/session.validator";
import type {
    InvitationInput,
    InvitationRole,
    JoinInvitationInput,
} from "../validators/invitation.validator";

interface Envelope<T> {
    data: T;
}

export type SessionStatus =
    | "SCHEDULED"
    | "LIVE"
    | "COMPLETED"
    | "CANCELLED"
    | "EXPIRED";

export type SessionType = "INTERVIEW" | "COLLABORATION";

export type ParticipantRole = InvitationRole | "OWNER";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface PairSession {
    id: string;
    title: string;
    description: string | null;
    creatorId: string;
    orgId: string | null;
    sessionType: SessionType;
    language: string;
    questionId?: string | null;
    status: SessionStatus;
    scheduledAt: string | null;
    startedAt?: string | null;
    endedAt?: string | null;
    endedBy?: string | null;
    endReason?: string | null;
    expiresAt: string | null;
    createdAt: string;
    updatedAt?: string;
}

export interface SessionParticipant {
    id: string;
    sessionId: string;
    userId: string | null;
    displayName: string;
    role: ParticipantRole;
    invitationId: string | null;
    joinedAt: string | null;
    leftAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface SessionInvitation {
    id: string;
    sessionId: string;
    invitedBy: string;
    invitedEmail: string | null;
    invitedUserId: string | null;
    role: ParticipantRole;
    status: InvitationStatus;
    expiresAt: string;
    acceptedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface CreatedInvitation extends SessionInvitation {
    token: string;
}

export interface SessionDetailResponse {
    session: PairSession;
    participants: SessionParticipant[];
    invitations: SessionInvitation[];
}

export interface CreateInvitationResponse {
    invitation: CreatedInvitation;
    email: string | null;
}

export interface JoinInvitationResponse {
    invitation: string | null;
    participant: SessionParticipant;
}

export const sessionsApi = {
    async list(signal?: AbortSignal) {
        const { data } = await api.get<Envelope<PairSession[]>>("/sessions", {
            signal,
        });
        return data.data;
    },
    async detail(id: string, signal?: AbortSignal) {
        const { data } = await api.get<Envelope<SessionDetailResponse>>(
            `/sessions/${id}`,
            { signal },
        );
        return data.data;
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
    async remove(id: string) {
        const { data } = await api.delete<Envelope<{ deleted: boolean }>>(
            `/sessions/${id}`,
        );
        return data.data.deleted;
    },
    async invite(sessionId: string, input: InvitationInput, key: string) {
        const { data } = await api.post<Envelope<CreateInvitationResponse>>(
            `/sessions/${sessionId}/invitations`,
            input,
            {
                headers: { "Idempotency-Key": key },
            },
        );
        return data.data;
    },
    async join(token: string, input: JoinInvitationInput, key: string) {
        const { data } = await api.post<Envelope<JoinInvitationResponse>>(
            `/sessions/join/${encodeURIComponent(token)}`,
            input,
            {
                headers: { "Idempotency-Key": key },
            },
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
            { signal },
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
