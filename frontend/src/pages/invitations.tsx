import { useCallback, type ReactNode } from "react";
import { Code2, MailOpen } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { JoinInvitationForm } from "../components/organisms/join-invitation-form";
import { Brand } from "../components/ui/brand";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { useResource } from "../lib/use-resource";
import { invitationsApi } from "../lib/workspace-api";
import { useGuestSession } from "../stores/guest";
import { useSession } from "../stores/session";
import { invitationTokenSchema } from "../validators/invitation.validator";

function InvitationLayout({ children }: { children: ReactNode }) {
    return (
        <main className="invitation-layout">
            <Brand />
            <section
                className="invitation-panel"
                aria-labelledby="invitation-heading"
            >
                {children}
            </section>
        </main>
    );
}

export function JoinInvitation() {
    const { hash } = useLocation();
    const user = useSession((state) => state.user);
    const token = invitationTokenSchema.safeParse(
        new URLSearchParams(hash.slice(1)).get("token"),
    );

    return (
        <InvitationLayout>
            <div className="invitation-icon">
                <MailOpen size={24} aria-hidden="true" />
            </div>
            <h1 id="invitation-heading">
                {token.success
                    ? "Join a session"
                    : "Invitation link unavailable"}
            </h1>
            {token.success ? (
                <>
                    <p>
                        {user
                            ? "Accept the invitation using your PairScope account."
                            : "Enter a name that other participants will recognize."}
                    </p>
                    <JoinInvitationForm
                        key={token.data}
                        token={token.data}
                        user={user}
                    />
                </>
            ) : (
                <p role="alert">
                    Open the original link from your invitation email or ask the
                    host for a new invitation.
                </p>
            )}
        </InvitationLayout>
    );
}

export function GuestSession() {
    const { sessionId } = useParams();
    const grant = useGuestSession((state) => state.grant);
    const setGrant = useGuestSession((state) => state.setGrant);
    const navigate = useNavigate();
    const accessToken =
        grant?.sessionId === sessionId ? grant?.accessToken : undefined;
    const load = useCallback(
        (signal: AbortSignal) =>
            sessionId && accessToken
                ? invitationsApi.guestSession(sessionId, accessToken, signal)
                : Promise.resolve(null),
        [sessionId, accessToken],
    );
    const { data, error } = useResource(load);

    return (
        <InvitationLayout>
            <div className="invitation-icon">
                <Code2 size={24} aria-hidden="true" />
            </div>
            <h1 id="invitation-heading">{data?.title ?? "Guest session"}</h1>
            {error ? (
                <p role="alert" className="error">
                    {error}
                </p>
            ) : !accessToken ? (
                <p>Open your invitation email to join a session as a guest.</p>
            ) : !data ? (
                <div aria-label="Loading session" role="status">
                    <Skeleton className="h-5 w-2/3" />
                </div>
            ) : (
                <>
                    <p>
                        {data.description ||
                            "You’ve joined this session as a guest."}
                    </p>
                    <dl className="detail-grid">
                        <div>
                            <dt>Status</dt>
                            <dd>{data.status.toLowerCase()}</dd>
                        </div>
                        <div>
                            <dt>Language</dt>
                            <dd>{data.language}</dd>
                        </div>
                    </dl>
                </>
            )}
            {accessToken ? (
                <Button
                    className="secondary"
                    onClick={() => {
                        setGrant(null);
                        navigate("/login", { replace: true });
                    }}
                >
                    Return to sign in
                </Button>
            ) : (
                <Link to="/login" className="back-link">
                    Go to sign in
                </Link>
            )}
        </InvitationLayout>
    );
}
