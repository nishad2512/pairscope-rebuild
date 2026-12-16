import { mock } from "vitest-mock-extended";
import type {
	ISessionRepository,
	Session,
} from "../../src/interfaces/session.interface";
import type {
	IParticipantRepository,
	Participant,
} from "../../src/interfaces/participant.interface";
import type { IIdempotencyRepository } from "../../src/interfaces/idempotency.inteface";
import { SessionService } from "../../src/services/session.service";

export const ownerId = "owner-id";
export const participantId = "participant-id";
export const outsiderId = "outsider-id";
export const sessionId = "session-id";
export const createdAt = new Date("2026-01-01T00:00:00.000Z");

export const sessionRow: Session = {
	id: sessionId,
	title: "Pairing session",
	description: null,
	creatorId: ownerId,
	orgId: null,
	sessionType: "COLLABORATION",
	language: "typescript",
	questionId: null,
	status: "LIVE",
	scheduledAt: null,
	startedAt: createdAt,
	endedAt: null,
	endedBy: null,
	endReason: null,
	expiresAt: null,
	createdAt,
	updatedAt: createdAt,
};

export const ownerParticipant: Participant = {
	id: "owner-participant-id",
	sessionId,
	userId: ownerId,
	displayName: "creator",
	role: "OWNER",
	invitationId: null,
	joinedAt: null,
	leftAt: null,
	createdAt,
	updatedAt: createdAt,
};

export function setupSessionService() {
	const sessionRepo = mock<ISessionRepository>();
	const idempotencyRepo = mock<IIdempotencyRepository>();
	const participantRepo = mock<IParticipantRepository>();
	const service = new SessionService(
		sessionRepo,
		idempotencyRepo,
		participantRepo,
	);
	return { service, sessionRepo, idempotencyRepo, participantRepo };
}
