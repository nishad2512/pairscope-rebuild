import type { Participant } from "@/interfaces/participant.interface";

export function toParticipantResponse(participant: Participant) {
    return {
        id: participant.id,
        sessionId: participant.sessionId,
        userId: participant.userId,
        displayName: participant.displayName,
        role: participant.role,
        invitationId: participant.invitationId,
        joinedAt: participant.joinedAt,
        leftAt: participant.leftAt,
        createdAt: participant.createdAt,
        updatedAt: participant.updatedAt,
    };
}
