import { UserCheck, Users } from "lucide-react";
import { displayDate, formatLabel, getInitials } from "../../lib/format";
import type {
    ParticipantRole,
    SessionParticipant,
} from "../../lib/workspace-api";
import { StatusBadge, type BadgeTone } from "../ui/status-badge";

export function roleBadgeTone(role: ParticipantRole): BadgeTone {
    switch (role) {
        case "OWNER":
            return "info";
        case "INTERVIEWER":
            return "success";
        case "CANDIDATE":
            return "warning";
        case "COLLABORATOR":
        case "OBSERVER":
            return "neutral";
    }
}

export function SessionParticipants({
    participants,
    currentUser,
}: {
    participants: SessionParticipant[];
    currentUser?: string;
}) {
    return (
        <section className="data-section" aria-label="Session participants">
            <div className="panel-section-header">
                <div>
                    <h2>Participants</h2>
                    <p className="panel-subtitle">
                        People who have joined this session.
                    </p>
                </div>
                <StatusBadge tone="neutral">
                    {participants.length}{" "}
                    {participants.length === 1 ? "person" : "people"}
                </StatusBadge>
            </div>
            <div className="data-table-card">
                {participants.length ? (
                    <div className="admin-table-scroll">
                        <table>
                            <caption className="sr-only">
                                Session participants
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">Participant</th>
                                    <th scope="col">Role</th>
                                    <th scope="col">Account</th>
                                    <th scope="col">Joined</th>
                                    <th scope="col">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {participants.map((participant) => {
                                    const isYou =
                                        Boolean(currentUser) &&
                                        participant.userId === currentUser;
                                    const isGuest = participant.userId === null;
                                    return (
                                        <tr key={participant.id}>
                                            <th scope="row">
                                                <div className="admin-user-identity">
                                                    <span
                                                        className="admin-user-avatar"
                                                        aria-hidden="true"
                                                    >
                                                        {getInitials(
                                                            participant.displayName,
                                                        )}
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            {
                                                                participant.displayName
                                                            }
                                                            {isYou && (
                                                                <span className="you-tag">
                                                                    {" "}
                                                                    (You)
                                                                </span>
                                                            )}
                                                        </strong>
                                                        <small>
                                                            {isGuest
                                                                ? "Joined via invite link"
                                                                : "Registered user"}
                                                        </small>
                                                    </div>
                                                </div>
                                            </th>
                                            <td>
                                                <StatusBadge
                                                    tone={roleBadgeTone(
                                                        participant.role,
                                                    )}
                                                >
                                                    {formatLabel(
                                                        participant.role,
                                                    )}
                                                </StatusBadge>
                                            </td>
                                            <td>
                                                {isGuest ? (
                                                    <span className="muted-text">
                                                        Guest
                                                    </span>
                                                ) : (
                                                    <span className="inline-meta">
                                                        <UserCheck
                                                            size={14}
                                                            aria-hidden="true"
                                                        />
                                                        Account
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                {displayDate(
                                                    participant.joinedAt ??
                                                        participant.createdAt,
                                                )}
                                            </td>
                                            <td>
                                                <StatusBadge
                                                    tone={
                                                        participant.leftAt
                                                            ? "neutral"
                                                            : "success"
                                                    }
                                                >
                                                    {participant.leftAt
                                                        ? `Left ${displayDate(participant.leftAt)}`
                                                        : "Active"}
                                                </StatusBadge>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="directory-empty">
                        <Users size={20} aria-hidden="true" />
                        <strong>No participants yet</strong>
                        <p>
                            Invite someone to join this session to see them
                            listed here.
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}
