import { useCallback, useMemo, useState } from "react";
import {
    CalendarClock,
    Clock,
    Code2,
    MailPlus,
    Pencil,
    Plus,
    Trash2,
    Users,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ConfirmAction } from "../components/molecules/confirm-action";
import { Pagination } from "../components/molecules/pagination";
import {
    SessionCard,
    sessionStatusTone,
} from "../components/molecules/session-card";
import {
    defaultSessionFilters,
    hasActiveSessionFilters,
    SessionFilters,
    type SessionFilterState,
    type SessionSort,
} from "../components/molecules/session-filters";
import { InvitationPanel } from "../components/organisms/invitation-panel";
import { SessionForm } from "../components/organisms/session-form";
import { SessionInvitations } from "../components/organisms/session-invitations";
import { SessionParticipants } from "../components/organisms/session-participants";
import { ActionToast, type ActionFeedback } from "../components/ui/action-toast";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { StatusBadge } from "../components/ui/status-badge";
import { currentUserId, errorMessage } from "../lib/api";
import { displayDate, formatLabel } from "../lib/format";
import { useResource } from "../lib/use-resource";
import {
    sessionsApi,
    type SessionInvitation,
    type SessionStatus,
    type SessionType,
} from "../lib/workspace-api";
import { useWorkspace } from "../stores/workspace";

const PAGE_SIZE = 6;
const validStatuses = new Set<string>([
    "ALL",
    "SCHEDULED",
    "LIVE",
    "COMPLETED",
    "CANCELLED",
    "EXPIRED",
]);
const validTypes = new Set<string>(["ALL", "COLLABORATION", "INTERVIEW"]);
const validSorts = new Set<string>(["newest", "oldest", "scheduled", "title"]);

export function SessionList() {
    const organization = useWorkspace((state) => state.organization);
    const [searchParams, setSearchParams] = useSearchParams();
    const [retry, setRetry] = useState(0);
    const load = useCallback(
        (signal: AbortSignal) => {
            void retry;
            return sessionsApi.list(signal);
        },
        [retry],
    );
    const { data: sessions, error } = useResource(load);

    const rawStatus = searchParams.get("status") ?? "ALL";
    const rawType = searchParams.get("type") ?? "ALL";
    const rawSort = searchParams.get("sort") ?? "newest";
    const rawPage = Number(searchParams.get("page") ?? "1");

    const filters: SessionFilterState = {
        search: searchParams.get("q") ?? "",
        status: (validStatuses.has(rawStatus)
            ? rawStatus
            : "ALL") as SessionFilterState["status"],
        type: (validTypes.has(rawType)
            ? rawType
            : "ALL") as SessionFilterState["type"],
        language: searchParams.get("language") ?? "ALL",
        sort: (validSorts.has(rawSort) ? rawSort : "newest") as SessionSort,
    };
    const requestedPage =
        Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

    function updateFilters(patch: Partial<SessionFilterState>) {
        const next: SessionFilterState = { ...filters, ...patch };
        const params = new URLSearchParams();
        if (next.search.trim()) params.set("q", next.search);
        if (next.status !== "ALL") params.set("status", next.status);
        if (next.type !== "ALL") params.set("type", next.type);
        if (next.language !== "ALL") params.set("language", next.language);
        if (next.sort !== "newest") params.set("sort", next.sort);
        setSearchParams(params, { replace: true });
    }

    function resetFilters() {
        setSearchParams(new URLSearchParams(), { replace: true });
    }

    function changePage(nextPage: number) {
        const params = new URLSearchParams(searchParams);
        if (nextPage <= 1) params.delete("page");
        else params.set("page", String(nextPage));
        setSearchParams(params, { replace: true });
    }

    const workspaceSessions = useMemo(() => {
        return (sessions ?? []).filter(
            (session) => (session.orgId ?? null) === (organization?.id ?? null),
        );
    }, [sessions, organization?.id]);

    const languages = useMemo(() => {
        const unique = new Set(
            workspaceSessions
                .map((session) => session.language.trim())
                .filter(Boolean),
        );
        return [...unique].sort((a, b) => a.localeCompare(b));
    }, [workspaceSessions]);

    const filteredSessions = useMemo(() => {
        const query = filters.search.trim().toLowerCase();
        const result = workspaceSessions.filter((session) => {
            if (
                filters.status !== "ALL" &&
                session.status !== (filters.status as SessionStatus)
            ) {
                return false;
            }
            if (
                filters.type !== "ALL" &&
                session.sessionType !== (filters.type as SessionType)
            ) {
                return false;
            }
            if (
                filters.language !== "ALL" &&
                session.language.toLowerCase() !==
                    filters.language.toLowerCase()
            ) {
                return false;
            }
            if (query) {
                const haystack = [
                    session.title,
                    session.description ?? "",
                    session.language,
                    session.sessionType,
                ]
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });

        return [...result].sort((a, b) => {
            switch (filters.sort) {
                case "oldest":
                    return Date.parse(a.createdAt) - Date.parse(b.createdAt);
                case "title":
                    return a.title.localeCompare(b.title);
                case "scheduled": {
                    const aTime = a.scheduledAt
                        ? Date.parse(a.scheduledAt)
                        : Number.POSITIVE_INFINITY;
                    const bTime = b.scheduledAt
                        ? Date.parse(b.scheduledAt)
                        : Number.POSITIVE_INFINITY;
                    if (aTime === bTime) {
                        return (
                            Date.parse(b.createdAt) - Date.parse(a.createdAt)
                        );
                    }
                    return aTime - bTime;
                }
                case "newest":
                default:
                    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
            }
        });
    }, [
        workspaceSessions,
        filters.search,
        filters.status,
        filters.type,
        filters.language,
        filters.sort,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredSessions.length / PAGE_SIZE),
    );
    const currentPage = Math.min(requestedPage, totalPages);
    const paginatedSessions = filteredSessions.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE,
    );
    const isFiltering = hasActiveSessionFilters(filters);

    return (
        <div className="dashboard-content">
            <div className="page-heading">
                <div>
                    <h1>Sessions</h1>
                    <p className="subtitle">
                        Pairing sessions you’ve created in{" "}
                        {organization?.name ?? "your personal workspace"}.
                    </p>
                </div>
                <Link to="/sessions/new" className="action">
                    <Plus size={17} aria-hidden="true" />
                    Create session
                </Link>
            </div>

            {error ? (
                <div role="alert" className="resource-card resource-state error-panel">
                    <p className="error">{error}</p>
                    <Button
                        className="secondary"
                        onClick={() => setRetry((value) => value + 1)}
                    >
                        Retry
                    </Button>
                </div>
            ) : !sessions ? (
                <div className="resource-grid" role="status">
                    <span className="sr-only">Loading sessions…</span>
                    {[1, 2, 3, 4, 5, 6].map((index) => (
                        <div
                            className="resource-card"
                            aria-hidden="true"
                            key={index}
                        >
                            <Skeleton className="h-5 w-1/3" />
                            <Skeleton className="h-6 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                        </div>
                    ))}
                </div>
            ) : workspaceSessions.length === 0 ? (
                <div className="resource-state resource-card empty-state-card">
                    <Code2 size={24} aria-hidden="true" />
                    <h2>No sessions yet</h2>
                    <p>
                        Create a collaboration or interview session to invite
                        participants and start pairing.
                    </p>
                    <Link to="/sessions/new" className="action">
                        <Plus size={16} aria-hidden="true" />
                        Create your first session
                    </Link>
                </div>
            ) : (
                <>
                    <SessionFilters
                        filters={filters}
                        languages={languages}
                        totalCount={workspaceSessions.length}
                        filteredCount={filteredSessions.length}
                        onChange={updateFilters}
                        onReset={resetFilters}
                    />

                    {paginatedSessions.length ? (
                        <>
                            <div className="resource-grid sessions-grid">
                                {paginatedSessions.map((session) => (
                                    <SessionCard
                                        key={session.id}
                                        session={session}
                                    />
                                ))}
                            </div>
                            <Pagination
                                page={currentPage}
                                pageSize={PAGE_SIZE}
                                totalItems={filteredSessions.length}
                                itemLabel={
                                    filteredSessions.length === 1
                                        ? "session"
                                        : "sessions"
                                }
                                onPageChange={changePage}
                            />
                        </>
                    ) : (
                        <div className="resource-state resource-card empty-state-card">
                            <Code2 size={22} aria-hidden="true" />
                            <h2>No matching sessions</h2>
                            <p>
                                {isFiltering
                                    ? "Try adjusting your search or clearing active filters."
                                    : "No sessions are available on this page."}
                            </p>
                            {isFiltering && (
                                <Button
                                    className="secondary"
                                    onClick={() =>
                                        updateFilters(defaultSessionFilters)
                                    }
                                >
                                    Clear filters
                                </Button>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export function SessionCreate() {
    const organization = useWorkspace((state) => state.organization);
    const workspaceName = organization?.name ?? "Personal workspace";
    return (
        <div className="dashboard-content">
            <Link className="back-link" to="/sessions">
                ← Sessions
            </Link>
            <div className="page-heading editor-page-heading">
                <div>
                    <h1>Create session</h1>
                    <p className="subtitle">
                        Set up a collaboration or interview session in{" "}
                        {workspaceName}.
                    </p>
                </div>
            </div>
            <SessionForm
                orgId={organization?.id ?? null}
                workspaceName={workspaceName}
            />
        </div>
    );
}

export function SessionDetails({ edit = false }: { edit?: boolean }) {
    const { sessionId = "" } = useParams();
    const navigate = useNavigate();
    const organization = useWorkspace((state) => state.organization);
    const [retry, setRetry] = useState(0);
    const [inviteOpen, setInviteOpen] = useState(false);
    const [createdInvitations, setCreatedInvitations] = useState<
        SessionInvitation[]
    >([]);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [feedback, setFeedback] = useState<ActionFeedback>();

    const load = useCallback(
        (signal: AbortSignal) => {
            void retry;
            return sessionsApi.detail(sessionId, signal);
        },
        [sessionId, retry],
    );
    const { data, error } = useResource(load);

    const userId = currentUserId();
    const session = data?.session;
    const participants = data?.participants ?? [];
    const invitations = useMemo(() => {
        const merged = new Map<string, SessionInvitation>();
        for (const invite of data?.invitations ?? []) {
            merged.set(invite.id, invite);
        }
        for (const invite of createdInvitations) {
            if (invite.sessionId === sessionId) {
                merged.set(invite.id, invite);
            }
        }
        return [...merged.values()];
    }, [data?.invitations, createdInvitations, sessionId]);

    const pendingInvites = invitations.filter(
        (invite) => invite.status === "PENDING",
    ).length;
    const acceptedInvites = invitations.filter(
        (invite) => invite.status === "ACCEPTED",
    ).length;

    const owner = Boolean(userId) && session?.creatorId === userId;
    const currentParticipant = participants.find(
        (participant) => Boolean(userId) && participant.userId === userId,
    );
    const canInvite =
        owner ||
        currentParticipant?.role === "OWNER" ||
        currentParticipant?.role === "INTERVIEWER";

    async function handleDelete() {
        if (!session || deleting) return;
        setDeleting(true);
        try {
            await sessionsApi.remove(session.id);
            navigate("/sessions", { replace: true });
        } catch (failure) {
            setFeedback({ tone: "error", message: errorMessage(failure) });
            setDeleting(false);
        }
    }

    function handleInvitationCreated(invitation: SessionInvitation) {
        setCreatedInvitations((prev) => [invitation, ...prev]);
        setFeedback({
            tone: "success",
            message: invitation.invitedEmail
                ? `Invitation created for ${invitation.invitedEmail}.`
                : "Single-use invitation link generated.",
        });
    }

    return (
        <div className="dashboard-content">
            {feedback && (
                <ActionToast
                    feedback={feedback}
                    onDismiss={() => setFeedback(undefined)}
                />
            )}
            {confirmDelete && session && (
                <ConfirmAction
                    title="Delete session?"
                    description={`"${session.title}" and its participants will be permanently removed.`}
                    confirmLabel={deleting ? "Deleting…" : "Delete session"}
                    onCancel={() => setConfirmDelete(false)}
                    onConfirm={() => {
                        setConfirmDelete(false);
                        void handleDelete();
                    }}
                />
            )}

            <Link
                className="back-link"
                to={edit && session ? `/sessions/${session.id}` : "/sessions"}
            >
                {edit && session ? "← Back to session" : "← Sessions"}
            </Link>

            {error ? (
                <div role="alert" className="resource-card resource-state error-panel">
                    <p className="error">{error}</p>
                    <Button
                        className="secondary"
                        onClick={() => setRetry((value) => value + 1)}
                    >
                        Retry
                    </Button>
                </div>
            ) : !data || !session ? (
                <div className="resource-form" role="status">
                    <span className="sr-only">Loading session…</span>
                    <Skeleton className="h-8 w-2/3" />
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-16 w-full" />
                </div>
            ) : (
                <>
                    <div className="page-heading">
                        <div className="session-title-block">
                            <div className="session-title-meta">
                                <StatusBadge
                                    tone={sessionStatusTone(session.status)}
                                >
                                    {formatLabel(session.status)}
                                </StatusBadge>
                                <span className="session-meta-chip">
                                    {formatLabel(session.sessionType)}
                                </span>
                                <span className="session-meta-chip">
                                    {session.language}
                                </span>
                            </div>
                            <h1>{edit ? "Edit session" : session.title}</h1>
                        </div>
                        {!edit && (
                            <div className="page-heading-actions">
                                {canInvite && (
                                    <Button
                                        onClick={() =>
                                            setInviteOpen((open) => !open)
                                        }
                                    >
                                        <MailPlus size={16} aria-hidden="true" />
                                        {inviteOpen
                                            ? "Hide invite form"
                                            : "Invite participant"}
                                    </Button>
                                )}
                                {owner && (
                                    <>
                                        <Link
                                            className="action secondary"
                                            to={`/sessions/${session.id}/edit`}
                                        >
                                            <Pencil size={15} aria-hidden="true" />
                                            Edit
                                        </Link>
                                        <Button
                                            className="secondary danger-outline"
                                            disabled={deleting}
                                            pending={deleting}
                                            onClick={() =>
                                                setConfirmDelete(true)
                                            }
                                        >
                                            {!deleting && (
                                                <Trash2
                                                    size={15}
                                                    aria-hidden="true"
                                                />
                                            )}
                                            Delete
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {edit ? (
                        owner ? (
                            <SessionForm
                                key={session.id}
                                session={session}
                                workspaceName={
                                    organization?.name ?? "Personal workspace"
                                }
                            />
                        ) : (
                            <p className="error resource-state">
                                Only the owner can edit this session.
                            </p>
                        )
                    ) : (
                        <div className="session-details-stack">
                            <section
                                className="summary-strip"
                                aria-label="Session summary"
                            >
                                <div className="summary-tile">
                                    <Users size={16} aria-hidden="true" />
                                    <div>
                                        <strong>{participants.length}</strong>
                                        <span>Participants</span>
                                    </div>
                                </div>
                                <div className="summary-tile">
                                    <MailPlus size={16} aria-hidden="true" />
                                    <div>
                                        <strong>{invitations.length}</strong>
                                        <span>Invitations</span>
                                    </div>
                                </div>
                                <div className="summary-tile">
                                    <Clock size={16} aria-hidden="true" />
                                    <div>
                                        <strong>{pendingInvites}</strong>
                                        <span>Pending invites</span>
                                    </div>
                                </div>
                                <div className="summary-tile">
                                    <CalendarClock
                                        size={16}
                                        aria-hidden="true"
                                    />
                                    <div>
                                        <strong>{acceptedInvites}</strong>
                                        <span>Accepted invites</span>
                                    </div>
                                </div>
                            </section>

                            <section
                                className="resource-card session-overview-card"
                                aria-label="Session information"
                            >
                                <div className="panel-section-header">
                                    <h2>Session details</h2>
                                </div>
                                <p className="session-overview-description">
                                    {session.description ||
                                        "No description added for this session."}
                                </p>
                                <dl className="detail-grid session-meta-grid">
                                    <div>
                                        <dt>Status</dt>
                                        <dd>{formatLabel(session.status)}</dd>
                                    </div>
                                    <div>
                                        <dt>Type</dt>
                                        <dd>
                                            {formatLabel(session.sessionType)}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Language</dt>
                                        <dd>{session.language}</dd>
                                    </div>
                                    <div>
                                        <dt>Scheduled start</dt>
                                        <dd>
                                            {displayDate(session.scheduledAt)}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Started at</dt>
                                        <dd>{displayDate(session.startedAt)}</dd>
                                    </div>
                                    <div>
                                        <dt>Expiration</dt>
                                        <dd>{displayDate(session.expiresAt)}</dd>
                                    </div>
                                    <div>
                                        <dt>Created</dt>
                                        <dd>{displayDate(session.createdAt)}</dd>
                                    </div>
                                    <div>
                                        <dt>Last updated</dt>
                                        <dd>{displayDate(session.updatedAt)}</dd>
                                    </div>
                                    {session.endedAt && (
                                        <div>
                                            <dt>Ended at</dt>
                                            <dd>
                                                {displayDate(session.endedAt)}
                                            </dd>
                                        </div>
                                    )}
                                    {session.endReason && (
                                        <div>
                                            <dt>End reason</dt>
                                            <dd>
                                                {formatLabel(session.endReason)}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </section>

                            {canInvite && inviteOpen && (
                                <InvitationPanel
                                    sessionId={session.id}
                                    sessionType={session.sessionType}
                                    onCreated={handleInvitationCreated}
                                    onClose={() => setInviteOpen(false)}
                                    onCopied={(message) =>
                                        setFeedback({
                                            tone: "success",
                                            message,
                                        })
                                    }
                                />
                            )}

                            <SessionParticipants
                                participants={participants}
                                currentUser={userId}
                            />

                            <SessionInvitations
                                invitations={invitations}
                                canInvite={canInvite}
                                onInviteClick={() => setInviteOpen(true)}
                            />
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
