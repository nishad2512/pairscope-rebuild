export const sessionTokens = {
	sessionController: Symbol("SessionController"),
	sessionService: Symbol("SessionService"),
	sessionRepository: Symbol("SessionRepository"),
	idempotencyRepository: Symbol("IdempotencyRepository"),
	participantRepository: Symbol("ParticipantRepository"),
	invitationRepository: Symbol("InvitationRepository"),
	invitationService: Symbol("InvitationService"),
	invitationController: Symbol("InvitationController"),
	userClient: Symbol("UserClient"),
	organizationClient: Symbol("OrganizationClient"),
	sessionInvitePublisher: Symbol("SessionInvitePublisher"),
} as const;
