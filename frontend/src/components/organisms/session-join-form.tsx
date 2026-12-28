import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, UserCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { errorMessage } from "../../lib/api";
import { displayDate, formatLabel } from "../../lib/format";
import {
    sessionsApi,
    type SessionParticipant,
} from "../../lib/workspace-api";
import { useSession } from "../../stores/session";
import { joinInvitationSchema } from "../../validators/invitation.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";
import { StatusBadge } from "../ui/status-badge";
import { roleBadgeTone } from "./session-participants";

export function SessionJoinForm({ token }: { token: string }) {
    const user = useSession((state) => state.user);
    const pendingKey = useRef<{ payload: string; key: string } | null>(null);
    const [displayName, setDisplayName] = useState(() =>
        user?.displayName ? user.displayName.trim().slice(0, 20) : "",
    );
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [fieldError, setFieldError] = useState("");
    const [joined, setJoined] = useState<SessionParticipant | null>(null);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        setError("");
        setFieldError("");

        const result = joinInvitationSchema.safeParse({ displayName });
        if (!result.success) {
            setFieldError(
                result.error.issues[0]?.message ?? "Enter a valid display name.",
            );
            return;
        }

        setBusy(true);
        try {
            const payload = JSON.stringify({ token, ...result.data });
            if (pendingKey.current?.payload !== payload) {
                pendingKey.current = { payload, key: crypto.randomUUID() };
            }
            const response = await sessionsApi.join(
                token,
                result.data,
                pendingKey.current.key,
            );
            setJoined(response.participant);
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    if (joined) {
        return (
            <div className="join-confirmation" role="status">
                <div className="join-success-icon" aria-hidden="true">
                    <CheckCircle2 size={28} />
                </div>
                <h1>You’re in</h1>
                <p className="subtitle">
                    Your invitation has been accepted and you’ve joined the
                    session as <strong>{joined.displayName}</strong>.
                </p>
                <dl className="detail-grid join-summary">
                    <div>
                        <dt>Display name</dt>
                        <dd>{joined.displayName}</dd>
                    </div>
                    <div>
                        <dt>Role</dt>
                        <dd>
                            <StatusBadge tone={roleBadgeTone(joined.role)}>
                                {formatLabel(joined.role)}
                            </StatusBadge>
                        </dd>
                    </div>
                    <div>
                        <dt>Joined at</dt>
                        <dd>
                            {displayDate(joined.joinedAt ?? joined.createdAt)}
                        </dd>
                    </div>
                    <div>
                        <dt>Access type</dt>
                        <dd>{joined.userId ? "Registered account" : "Guest"}</dd>
                    </div>
                </dl>
                <div className="form-actions join-actions">
                    {user ? (
                        <Link
                            to={`/sessions/${joined.sessionId}`}
                            className="action"
                        >
                            Open session
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                    ) : (
                        <>
                            <Link to="/signup" className="action secondary">
                                Create an account
                            </Link>
                            <Link to="/login" className="action">
                                Sign in
                            </Link>
                        </>
                    )}
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="join-identity-banner">
                {user ? (
                    <>
                        <UserCheck size={17} aria-hidden="true" />
                        <span>
                            Joining as <strong>{user.email}</strong>
                        </span>
                    </>
                ) : (
                    <>
                        <UserRound size={17} aria-hidden="true" />
                        <span>
                            Joining as a <strong>guest</strong>.{" "}
                            <Link to="/login" className="portal-link inline-link">
                                Sign in
                            </Link>{" "}
                            to link your account.
                        </span>
                    </>
                )}
            </div>

            <form className="auth-form" noValidate onSubmit={submit}>
                <FormField
                    name="displayName"
                    label="Display name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    error={fieldError}
                    placeholder="Alex Rivera"
                    maxLength={20}
                    autoComplete="name"
                />
                <span className="field-hint">
                    Shown to other participants (3–20 characters).
                </span>

                {error && (
                    <p className="error" role="alert">
                        {error}
                    </p>
                )}

                <Button type="submit" pending={busy}>
                    {busy ? "Joining session…" : "Join session"}
                    {!busy && <ArrowRight size={16} aria-hidden="true" />}
                </Button>
            </form>
        </>
    );
}
