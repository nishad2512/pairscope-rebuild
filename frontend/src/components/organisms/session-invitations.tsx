import { useMemo, useState } from "react";
import { Link2, Mail, MailPlus } from "lucide-react";
import { displayDate, formatLabel } from "../../lib/format";
import type {
    InvitationStatus,
    SessionInvitation,
} from "../../lib/workspace-api";
import { Button } from "../ui/button";
import { StatusBadge, type BadgeTone } from "../ui/status-badge";
import { roleBadgeTone } from "./session-participants";

const statusOptions: Array<{
    value: "ALL" | InvitationStatus;
    label: string;
}> = [
    { value: "ALL", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "ACCEPTED", label: "Accepted" },
    { value: "EXPIRED", label: "Expired" },
    { value: "REVOKED", label: "Revoked" },
];

export function invitationStatusTone(status: InvitationStatus): BadgeTone {
    switch (status) {
        case "PENDING":
            return "warning";
        case "ACCEPTED":
            return "success";
        case "REVOKED":
        case "EXPIRED":
            return "danger";
    }
}

export function SessionInvitations({
    invitations,
    canInvite,
    onInviteClick,
}: {
    invitations: SessionInvitation[];
    canInvite: boolean;
    onInviteClick?: () => void;
}) {
    const [statusFilter, setStatusFilter] = useState<"ALL" | InvitationStatus>(
        "ALL",
    );

    const counts = useMemo(() => {
        return invitations.reduce<Record<string, number>>((acc, invite) => {
            acc[invite.status] = (acc[invite.status] ?? 0) + 1;
            return acc;
        }, {});
    }, [invitations]);

    const filtered = useMemo(() => {
        const list =
            statusFilter === "ALL"
                ? invitations
                : invitations.filter((invite) => invite.status === statusFilter);
        return [...list].sort(
            (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
        );
    }, [invitations, statusFilter]);

    return (
        <section className="data-section" aria-label="Invited users">
            <div className="panel-section-header">
                <div>
                    <h2>Invited users</h2>
                    <p className="panel-subtitle">
                        Track pending invitations, accepted links, and
                        expirations.
                    </p>
                </div>
                <StatusBadge tone="neutral">
                    {invitations.length}{" "}
                    {invitations.length === 1 ? "invite" : "invites"}
                </StatusBadge>
            </div>

            {invitations.length > 0 && (
                <div
                    className="status-filter-pills"
                    role="group"
                    aria-label="Filter invitations by status"
                >
                    {statusOptions.map((option) => {
                        const count =
                            option.value === "ALL"
                                ? invitations.length
                                : (counts[option.value] ?? 0);
                        if (option.value !== "ALL" && count === 0) return null;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                className="filter-pill"
                                aria-pressed={statusFilter === option.value}
                                onClick={() => setStatusFilter(option.value)}
                            >
                                {option.label}
                                <span>{count}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="data-table-card">
                {filtered.length ? (
                    <div className="admin-table-scroll">
                        <table>
                            <caption className="sr-only">
                                Session invitations
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">Invitee</th>
                                    <th scope="col">Role</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Created</th>
                                    <th scope="col">Expires</th>
                                    <th scope="col">Accepted</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((invite) => {
                                    const isLinkInvite = !invite.invitedEmail;
                                    return (
                                        <tr key={invite.id}>
                                            <th scope="row">
                                                <div className="admin-user-identity">
                                                    <span
                                                        className="admin-user-avatar"
                                                        aria-hidden="true"
                                                    >
                                                        {isLinkInvite ? (
                                                            <Link2 size={15} />
                                                        ) : (
                                                            <Mail size={15} />
                                                        )}
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            {invite.invitedEmail ??
                                                                "Open invite link"}
                                                        </strong>
                                                        <small>
                                                            {invite.invitedUserId
                                                                ? "Registered account"
                                                                : isLinkInvite
                                                                  ? "Single-use shareable link"
                                                                  : "Email invitation"}
                                                        </small>
                                                    </div>
                                                </div>
                                            </th>
                                            <td>
                                                <StatusBadge
                                                    tone={roleBadgeTone(
                                                        invite.role,
                                                    )}
                                                >
                                                    {formatLabel(invite.role)}
                                                </StatusBadge>
                                            </td>
                                            <td>
                                                <StatusBadge
                                                    tone={invitationStatusTone(
                                                        invite.status,
                                                    )}
                                                >
                                                    {formatLabel(invite.status)}
                                                </StatusBadge>
                                            </td>
                                            <td>
                                                {displayDate(invite.createdAt)}
                                            </td>
                                            <td>
                                                {displayDate(invite.expiresAt)}
                                            </td>
                                            <td>
                                                {displayDate(invite.acceptedAt)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="directory-empty">
                        <MailPlus size={20} aria-hidden="true" />
                        <strong>
                            {invitations.length
                                ? "No matching invitations"
                                : "No invitations sent yet"}
                        </strong>
                        <p>
                            {invitations.length
                                ? "Try switching the status filter to view other invitations."
                                : "Create an email invitation or single-use link to bring collaborators in."}
                        </p>
                        {!invitations.length && canInvite && onInviteClick && (
                            <Button
                                className="secondary"
                                onClick={onInviteClick}
                            >
                                Invite participant
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
