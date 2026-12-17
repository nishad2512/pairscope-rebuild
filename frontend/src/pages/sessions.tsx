import { InvitationForm } from "../components/organisms/invitation-form";
import { SessionParticipants } from "../components/molecules/session-participants";
import { useCallback } from "react";
import { ArrowUpRight, Code2, Plus } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useWorkspace } from "../stores/workspace";
import { Skeleton } from "../components/ui/skeleton";
import { SessionForm } from "../components/organisms/session-form";
import { currentUserId } from "../lib/api";
import { sessionsApi } from "../lib/workspace-api";
import { useResource } from "../lib/use-resource";

const displayDate = (value: string | null) =>
    value
        ? new Date(value).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
          })
        : "—";
export function SessionList() {
    const organization = useWorkspace((state) => state.organization);
    const orgId = organization?.id;
    const load = useCallback(
        (signal: AbortSignal) =>
            orgId
                ? sessionsApi.listForOrganization(orgId, signal)
                : sessionsApi.list(signal),
        [orgId],
    );
    const { data: sessions, error } = useResource(load);
    const data = orgId
        ? sessions
        : sessions?.filter((session) => !session.orgId);

    return (
        <div className="dashboard-content">
            <div className="page-heading">
                <div>
                    <h1>Sessions</h1>
                    <p className="subtitle">
                        {organization
                            ? `Sessions in ${organization.name}.`
                            : "Pairing sessions you’ve created."}
                    </p>
                </div>
                <Link to="/sessions/new" className="action">
                    <Plus size={17} />
                    Create session
                </Link>
            </div>
            {error ? (
                <p role="alert" className="error resource-state">
                    {error}
                </p>
            ) : !data ? (
                <div className="resource-grid" role="status">
                    <span className="sr-only">Loading sessions…</span>
                    {[1, 2, 3].map((index) => (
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
            ) : data.length ? (
                <div className="resource-grid">
                    {data.map((session) => (
                        <Link
                            to={`/sessions/${session.id}`}
                            key={session.id}
                            className="resource-card"
                        >
                            <div className="resource-card-top">
                                <Code2 size={19} />
                                <span className="workspace-badge">
                                    {session.status.toLowerCase()}
                                </span>
                            </div>
                            <h2>{session.title}</h2>
                            <p>
                                {session.language} ·{" "}
                                {session.sessionType.toLowerCase()}
                            </p>
                            <div className="resource-card-top">
                                <span>
                                    {displayDate(
                                        session.scheduledAt ??
                                            session.createdAt,
                                    )}
                                </span>
                                <ArrowUpRight size={17} />
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="resource-state resource-card">
                    <h2>No sessions yet</h2>
                    <p>Create a session to start pairing.</p>
                </div>
            )}
        </div>
    );
}
export function SessionCreate() {
    const organization = useWorkspace((state) => state.organization);
    return (
        <div className="dashboard-content">
            <Link className="back-link" to="/sessions">
                ← Sessions
            </Link>
            <h1>Create session</h1>
            <SessionForm orgId={organization?.id ?? null} />
        </div>
    );
}
export function SessionDetails({ edit = false }: { edit?: boolean }) {
    const { sessionId = "" } = useParams();
    const load = useCallback(
        (signal: AbortSignal) => sessionsApi.detail(sessionId, signal),
        [sessionId],
    );
    const { data, error } = useResource(load);
    const userId = currentUserId();
    const owner = !!data && data.creatorId === userId;
    const canInvite =
        !!data &&
        ["LIVE", "SCHEDULED"].includes(data.status) &&
        (!data.expiresAt || Date.parse(data.expiresAt) > Date.now()) &&
        (owner ||
            data.participants?.some(
                (participant) =>
                    participant.userId === userId &&
                    ["OWNER", "INTERVIEWER"].includes(participant.role),
            ));
    return (
        <div className="dashboard-content">
            <Link className="back-link" to="/sessions">
                ← Sessions
            </Link>
            {error ? (
                <p role="alert" className="error resource-state">
                    {error}
                </p>
            ) : !data ? (
                <div className="resource-form" role="status">
                    <span className="sr-only">Loading session…</span>
                    <Skeleton className="h-8 w-2/3" />
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-16 w-full" />
                </div>
            ) : (
                <>
                    <div className="page-heading">
                        <div>
                            <h1>{edit ? "Edit session" : data.title}</h1>
                            <p className="subtitle">
                                {data.sessionType.toLowerCase()} ·{" "}
                                {data.language}
                            </p>
                        </div>
                        {!edit && owner && (
                            <Link
                                className="action"
                                to={`/sessions/${data.id}/edit`}
                            >
                                Edit session
                            </Link>
                        )}
                    </div>
                    {edit ? (
                        owner ? (
                            <SessionForm key={data.id} session={data} />
                        ) : (
                            <p className="error">
                                Only the owner can edit this session.
                            </p>
                        )
                    ) : (
                        <div className="session-detail-stack">
                            <div className="resource-form">
                                <p>
                                    {data.description ||
                                        "No description added."}
                                </p>
                                <dl className="detail-grid">
                                    <div>
                                        <dt>Status</dt>
                                        <dd>{data.status.toLowerCase()}</dd>
                                    </div>
                                    <div>
                                        <dt>Scheduled start</dt>
                                        <dd>{displayDate(data.scheduledAt)}</dd>
                                    </div>
                                    <div>
                                        <dt>Expiration</dt>
                                        <dd>{displayDate(data.expiresAt)}</dd>
                                    </div>
                                </dl>
                            </div>
                            <SessionParticipants
                                participants={data.participants ?? []}
                            />
                            {canInvite && (
                                <InvitationForm
                                    key={data.id}
                                    sessionId={data.id}
                                />
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
