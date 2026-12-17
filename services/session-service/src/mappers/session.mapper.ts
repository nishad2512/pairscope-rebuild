import type { ParticipantResponse } from "./participant.mapper";
import type { Session } from "@/interfaces/session.interface";

type JsonDate<T> = T extends Date ? string : T;

export type SessionResponse = {
    [Key in keyof Session]: JsonDate<Session[Key]>;
};

export interface SessionDetailsResponse extends SessionResponse {
    participants: ParticipantResponse[];
}

export function toSessionResponse(
    session: Session | SessionResponse,
): SessionResponse {
    return {
        id: session.id,
        title: session.title,
        description: session.description,
        creatorId: session.creatorId,
        orgId: session.orgId,
        sessionType: session.sessionType,
        language: session.language,
        questionId: session.questionId,
        status: session.status,
        scheduledAt:
            session.scheduledAt instanceof Date
                ? session.scheduledAt.toISOString()
                : session.scheduledAt,
        startedAt:
            session.startedAt instanceof Date
                ? session.startedAt.toISOString()
                : session.startedAt,
        endedAt:
            session.endedAt instanceof Date
                ? session.endedAt.toISOString()
                : session.endedAt,
        endedBy: session.endedBy,
        endReason: session.endReason,
        expiresAt:
            session.expiresAt instanceof Date
                ? session.expiresAt.toISOString()
                : session.expiresAt,
        createdAt:
            session.createdAt instanceof Date
                ? session.createdAt.toISOString()
                : session.createdAt,
        updatedAt:
            session.updatedAt instanceof Date
                ? session.updatedAt.toISOString()
                : session.updatedAt,
    };
}
