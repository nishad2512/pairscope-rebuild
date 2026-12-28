import { ArrowUpRight, CalendarClock, Code2 } from "lucide-react";
import { Link } from "react-router-dom";
import { displayDate, formatLabel } from "../../lib/format";
import type { PairSession, SessionStatus } from "../../lib/workspace-api";
import { StatusBadge, type BadgeTone } from "../ui/status-badge";

export function sessionStatusTone(status: SessionStatus): BadgeTone {
    switch (status) {
        case "LIVE":
            return "success";
        case "SCHEDULED":
            return "info";
        case "COMPLETED":
            return "neutral";
        case "CANCELLED":
        case "EXPIRED":
            return "danger";
    }
}

export function SessionCard({ session }: { session: PairSession }) {
    return (
        <Link to={`/sessions/${session.id}`} className="resource-card session-card">
            <div className="resource-card-top">
                <span className="session-card-icon" aria-hidden="true">
                    <Code2 size={18} />
                </span>
                <StatusBadge tone={sessionStatusTone(session.status)}>
                    {formatLabel(session.status)}
                </StatusBadge>
            </div>
            <div className="session-card-body">
                <h2>{session.title}</h2>
                {session.description && (
                    <p className="session-card-description">
                        {session.description}
                    </p>
                )}
                <p className="session-card-meta">
                    <span>{session.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatLabel(session.sessionType)}</span>
                </p>
            </div>
            <div className="resource-card-top session-card-footer">
                <span className="session-card-date">
                    <CalendarClock size={14} aria-hidden="true" />
                    {displayDate(session.scheduledAt ?? session.createdAt)}
                </span>
                <ArrowUpRight size={17} aria-hidden="true" />
            </div>
        </Link>
    );
}
