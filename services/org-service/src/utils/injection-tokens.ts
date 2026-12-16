export const orgTokens = {
	organizationController: Symbol("OrganizationController"),
	organizationService: Symbol("OrganizationService"),
	organizationRepository: Symbol("OrganizationRepository"),
	membershipRepository: Symbol("MembershipRepository"),
	idempotencyRepository: Symbol("IdempotencyRepository"),
} as const;
