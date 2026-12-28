import { useMemo, useState } from "react";
import { Search, UserCheck, Users, X } from "lucide-react";
import { displayDate, formatLabel, getInitials } from "../../lib/format";
import type {
    ParticipantRole,
    SessionParticipant,
} from "../../lib/workspace-api";
import { Button } from "../ui/button";
import { StatusBadge, type BadgeTone } from "../ui/status-badge";

const roleOptions: ParticipantRole[] = [
    "OWNER",
    "INTERVIEWER",
    "CANDIDATE",
    "COLLABORATOR",
    "OBSERVER",
];

type AccountFilter = "ALL" | "REGISTERED" | "GUEST";
type PresenceFilter = "ALL" | "ACTIVE" | "LEFT";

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
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<"ALL" | ParticipantRole>("ALL");
    const [accountFilter, setAccountFilter] = useState<AccountFilter>("ALL");
    const [presenceFilter, setPresenceFilter] = useState<PresenceFilter>("ALL");

    const isFiltering =
        search.trim().length > 0 ||
        roleFilter !== "ALL" ||
        accountFilter !== "ALL" ||
        presenceFilter !== "ALL";

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        return participants.filter((participant) => {
            const isGuest = participant.userId === null;
            if (roleFilter !== "ALL" && participant.role !== roleFilter) {
                return false;
            }
            if (accountFilter === "GUEST" && !isGuest) return false;
            if (accountFilter === "REGISTERED" && isGuest) return false;
            if (presenceFilter === "ACTIVE" && participant.leftAt) return false;
            if (presenceFilter === "LEFT" && !participant.leftAt) return false;
            if (query) {
                const haystack = [
                    participant.displayName,
                    participant.role,
                    isGuest ? "guest invite link" : "registered account",
                ]
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [participants, search, roleFilter, accountFilter, presenceFilter]);

    function resetFilters() {
        setSearch("");
        setRoleFilter("ALL");
        setAccountFilter("ALL");
        setPresenceFilter("ALL");
    }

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
                    {isFiltering
                        ? `${filtered.length} of ${participants.length}`
                        : `${participants.length} ${participants.length === 1 ? "person" : "people"}`}
                </StatusBadge>
            </div>

            {participants.length > 0 && (
                <div
                    className="inline-filter-bar"
                    role="search"
                    aria-label="Filter participants"
                >
                    <div className="filter-toolbar-row">
                        <div className="search-input-wrap">
                            <Search
                                size={16}
                                className="search-input-icon"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search participants by name or role…"
                                aria-label="Search participants"
                            />
                            {search && (
                                <button
                                    type="button"
                                    className="search-clear-btn"
                                    aria-label="Clear participant search"
                                    onClick={() => setSearch("")}
                                >
                                    <X size={15} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                        <div className="filter-selects">
                            <label className="filter-select">
                                <span className="sr-only">Filter by role</span>
                                <select
                                    value={roleFilter}
                                    onChange={(event) =>
                                        setRoleFilter(
                                            event.target.value as
                                                | "ALL"
                                                | ParticipantRole,
                                        )
                                    }
                                >
                                    <option value="ALL">All roles</option>
                                    {roleOptions.map((role) => (
                                        <option key={role} value={role}>
                                            {formatLabel(role)}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="filter-select">
                                <span className="sr-only">
                                    Filter by account type
                                </span>
                                <select
                                    value={accountFilter}
                                    onChange={(event) =>
                                        setAccountFilter(
                                            event.target.value as AccountFilter,
                                        )
                                    }
                                >
                                    <option value="ALL">All accounts</option>
                                    <option value="REGISTERED">
                                        Registered
                                    </option>
                                    <option value="GUEST">Guest</option>
                                </select>
                            </label>
                            <label className="filter-select">
                                <span className="sr-only">
                                    Filter by status
                                </span>
                                <select
                                    value={presenceFilter}
                                    onChange={(event) =>
                                        setPresenceFilter(
                                            event.target
                                                .value as PresenceFilter,
                                        )
                                    }
                                >
                                    <option value="ALL">All statuses</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="LEFT">Left</option>
                                </select>
                            </label>
                            {isFiltering && (
                                <Button
                                    className="secondary filter-reset-btn"
                                    onClick={resetFilters}
                                >
                                    <X size={14} aria-hidden="true" />
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="data-table-card">
                {filtered.length ? (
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
                                {filtered.map((participant) => {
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
                        <strong>
                            {participants.length
                                ? "No matching participants"
                                : "No participants yet"}
                        </strong>
                        <p>
                            {participants.length
                                ? "Try adjusting your search or clearing the active filters."
                                : "Invite someone to join this session to see them listed here."}
                        </p>
                        {isFiltering && (
                            <Button
                                className="secondary"
                                onClick={resetFilters}
                            >
                                Clear filters
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
