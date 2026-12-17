import { UsersRound } from "lucide-react";
import type { SessionParticipant } from "../../lib/workspace-api";

export function SessionParticipants({
    participants,
}: {
    participants: SessionParticipant[];
}) {
    return (
        <section
            className="resource-form"
            aria-labelledby="session-participants"
        >
            <h2 id="session-participants">
                <UsersRound size={18} aria-hidden="true" /> Participants
            </h2>
            {participants.length ? (
                <ul className="participant-list">
                    {participants.map((participant) => (
                        <li key={participant.id}>
                            <span>
                                {participant.displayName}
                                {!participant.userId && <small>Guest</small>}
                                {participant.leftAt && (
                                    <small>Left session</small>
                                )}
                            </span>
                            <span className="workspace-badge">
                                {participant.role.toLowerCase()}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p>No participants yet.</p>
            )}
        </section>
    );
}
