import type { Session } from "@/interfaces/session.interface";

export function toSessionResponse(session: Session) {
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
        scheduledAt: session.scheduledAt,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        endedBy: session.endedBy,
        endReason: session.endReason,
        expiresAt: session.expiresAt,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
    };
}
