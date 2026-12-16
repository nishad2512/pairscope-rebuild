import type { Participant } from "@/interfaces/participant.interface";

type JsonDate<T> = T extends Date ? string : T;

export type ParticipantResponse = {
    [Key in keyof Participant]: JsonDate<Participant[Key]>;
};

export function toParticipantResponse(
    participant: Participant | ParticipantResponse,
): ParticipantResponse {
    return {
        id: participant.id,
        sessionId: participant.sessionId,
        userId: participant.userId,
        displayName: participant.displayName,
        role: participant.role,
        invitationId: participant.invitationId,
        joinedAt:
            participant.joinedAt instanceof Date
                ? participant.joinedAt.toISOString()
                : participant.joinedAt,
        leftAt:
            participant.leftAt instanceof Date
                ? participant.leftAt.toISOString()
                : participant.leftAt,
        createdAt:
            participant.createdAt instanceof Date
                ? participant.createdAt.toISOString()
                : participant.createdAt,
        updatedAt:
            participant.updatedAt instanceof Date
                ? participant.updatedAt.toISOString()
                : participant.updatedAt,
    };
}
