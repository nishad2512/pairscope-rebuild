import type { Invitation } from "@/interfaces/invitation.interface";

type JsonDate<T> = T extends Date ? string : T;

export type InvitationResponse = {
    [Key in Exclude<keyof Invitation, "tokenHash">]: JsonDate<
        Invitation[Key]
    >;
};

export type CreatedInvitationResponse = InvitationResponse & { token: string };

export function toInvitationResponse(
    invitation: Invitation | InvitationResponse,
): InvitationResponse {
    return {
        id: invitation.id,
        acceptedAt: invitation?.acceptedAt?.toString() ?? null,
        role: invitation.role,
        createdAt: invitation.createdAt.toString(),
        updatedAt: invitation.updatedAt.toString(),
        expiresAt: invitation.expiresAt.toString(),
        invitedBy: invitation.invitedBy,
        invitedEmail: invitation.invitedEmail,
        sessionId: invitation.sessionId,
        invitedUserId: invitation.invitedUserId,
        status: invitation.status,
    };
}
