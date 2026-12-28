import { useRef, useState, type FormEvent } from "react";
import { Check, Copy, Link2, Mail, Send, X } from "lucide-react";
import { errorMessage } from "../../lib/api";
import { displayDate, formatLabel, getInviteLink } from "../../lib/format";
import {
    sessionsApi,
    type CreatedInvitation,
    type SessionInvitation,
    type SessionType,
} from "../../lib/workspace-api";
import {
    invitationRoles,
    invitationSchema,
    type InvitationRole,
} from "../../validators/invitation.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";
import { StatusBadge } from "../ui/status-badge";

const roleDescriptions: Record<InvitationRole, string> = {
    INTERVIEWER: "Can lead the interview and invite others.",
    CANDIDATE: "Joins as the interviewee.",
    COLLABORATOR: "Can collaborate inside the session.",
    OBSERVER: "Joins with read-only visibility.",
};

export function InvitationPanel({
    sessionId,
    sessionType,
    onCreated,
    onClose,
    onCopied,
}: {
    sessionId: string;
    sessionType: SessionType;
    onCreated: (invitation: SessionInvitation) => void;
    onClose?: () => void;
    onCopied?: (message: string) => void;
}) {
    const defaultRole: InvitationRole =
        sessionType === "INTERVIEW" ? "CANDIDATE" : "COLLABORATOR";
    const pendingKey = useRef<{ payload: string; key: string } | null>(null);
    const linkInputRef = useRef<HTMLInputElement>(null);
    const [role, setRole] = useState<InvitationRole>(defaultRole);
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [created, setCreated] = useState<{
        invitation: CreatedInvitation;
        emailStatus: string | null;
    } | null>(null);
    const [copied, setCopied] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        setError("");
        setErrors({});

        const result = invitationSchema.safeParse({ email, role });
        if (!result.success) {
            setErrors(
                Object.fromEntries(
                    result.error.issues.map((issue) => [
                        String(issue.path[0]),
                        issue.message,
                    ]),
                ),
            );
            return;
        }

        setBusy(true);
        try {
            const payload = JSON.stringify({
                sessionId,
                ...result.data,
            });
            if (pendingKey.current?.payload !== payload) {
                pendingKey.current = { payload, key: crypto.randomUUID() };
            }
            const response = await sessionsApi.invite(
                sessionId,
                result.data,
                pendingKey.current.key,
            );
            pendingKey.current = null;
            setCopied(false);
            setEmail("");
            setCreated({
                invitation: response.invitation,
                emailStatus: response.email,
            });
            onCreated(response.invitation);
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    async function copyLink() {
        if (!created) return;
        const link = getInviteLink(created.invitation.token);
        try {
            await navigator.clipboard.writeText(link);
        } catch {
            linkInputRef.current?.select();
            document.execCommand("copy");
        }
        setCopied(true);
        onCopied?.("Invitation link copied to clipboard.");
        window.setTimeout(() => setCopied(false), 2500);
    }

    const inviteLink = created ? getInviteLink(created.invitation.token) : "";

    return (
        <section className="resource-card invite-panel" aria-label="Invite participant">
            <div className="panel-section-header">
                <div>
                    <h2>Invite participant</h2>
                    <p className="panel-subtitle">
                        Add an email for a personal invite, or leave it blank to
                        generate a single-use link.
                    </p>
                </div>
                {onClose && (
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Close invite panel"
                        onClick={onClose}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                )}
            </div>

            <form className="invite-form" noValidate onSubmit={submit}>
                <div className="form-grid">
                    <FormField
                        name="email"
                        type="email"
                        label="Email address (optional)"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        error={errors.email}
                        placeholder="teammate@example.com"
                        aria-required={false}
                    />
                    <div className="field">
                        <label htmlFor="invite-role">Role</label>
                        <select
                            id="invite-role"
                            name="role"
                            value={role}
                            onChange={(event) =>
                                setRole(event.target.value as InvitationRole)
                            }
                        >
                            {invitationRoles.map((item) => (
                                <option key={item} value={item}>
                                    {formatLabel(item)}
                                </option>
                            ))}
                        </select>
                        <span className="field-hint">
                            {roleDescriptions[role]}
                        </span>
                    </div>
                </div>

                {error && (
                    <p className="error" role="alert">
                        {error}
                    </p>
                )}

                <div className="form-actions">
                    <Button type="submit" pending={busy}>
                        {!busy && <Send size={15} aria-hidden="true" />}
                        {busy
                            ? "Creating invitation…"
                            : email.trim()
                              ? "Create & queue invite"
                              : "Generate invite link"}
                    </Button>
                </div>
            </form>

            {created && (
                <div className="invite-result" role="status">
                    <div className="invite-result-header">
                        <div className="invite-result-title">
                            <Link2 size={16} aria-hidden="true" />
                            <strong>Invitation link ready</strong>
                        </div>
                        <StatusBadge tone="warning">Shown once</StatusBadge>
                    </div>
                    <p className="invite-result-note">
                        Copy this link now. For security, the invitation token
                        cannot be viewed again after you leave or create another
                        invite.
                    </p>
                    <div className="copy-link-row">
                        <input
                            ref={linkInputRef}
                            type="text"
                            readOnly
                            value={inviteLink}
                            aria-label="Shareable invitation link"
                            onFocus={(event) => event.currentTarget.select()}
                        />
                        <Button className="secondary" onClick={() => void copyLink()}>
                            {copied ? (
                                <>
                                    <Check size={15} aria-hidden="true" />
                                    Copied
                                </>
                            ) : (
                                <>
                                    <Copy size={15} aria-hidden="true" />
                                    Copy link
                                </>
                            )}
                        </Button>
                    </div>
                    <div className="invite-result-meta">
                        <span>
                            Role: <strong>{formatLabel(created.invitation.role)}</strong>
                        </span>
                        <span>
                            Expires:{" "}
                            <strong>
                                {displayDate(created.invitation.expiresAt)}
                            </strong>
                        </span>
                        {created.invitation.invitedEmail && (
                            <span className="invite-email-status">
                                <Mail size={13} aria-hidden="true" />
                                {created.invitation.invitedEmail}
                                {created.emailStatus
                                    ? ` (${formatLabel(created.emailStatus)})`
                                    : ""}
                            </span>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
