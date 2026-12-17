import { useRef, useState, type FormEvent } from "react";
import { MailPlus } from "lucide-react";
import { errorMessage } from "../../lib/api";
import { sessionsApi } from "../../lib/workspace-api";
import {
    createInvitationSchema,
    invitationRoles,
} from "../../validators/invitation.validator";
import { FormField } from "../molecules/form-field";
import { ActionToast, type ActionFeedback } from "../ui/action-toast";
import { Button } from "../ui/button";

export function InvitationForm({ sessionId }: { sessionId: string }) {
    const [shown, setShown] = useState(false);
    const [pending, setPending] = useState(false);
    const request = useRef(false);
    const [emailError, setEmailError] = useState<string>();
    const [feedback, setFeedback] = useState<ActionFeedback>();

    async function send(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (request.current) return;
        const form = event.currentTarget;
        const result = createInvitationSchema.safeParse(
            Object.fromEntries(new FormData(form)),
        );
        setFeedback(undefined);
        setEmailError(undefined);
        if (!result.success) {
            const issue = result.error.issues[0];
            if (issue?.path[0] === "recipientEmail") {
                setEmailError(issue.message);
                (
                    form.elements.namedItem(
                        "recipientEmail",
                    ) as HTMLInputElement
                )?.focus();
            } else {
                setFeedback({
                    tone: "error",
                    message: "Select a role and expiration.",
                });
            }
            return;
        }

        const { recipientEmail, role, validity } = result.data;
        request.current = true;
        setPending(true);
        try {
            await sessionsApi.invite(sessionId, {
                recipientEmail,
                role,
                expiresAt: new Date(
                    Date.now() + Number(validity) * 3_600_000,
                ).toISOString(),
            });
            setShown(false);
            setFeedback({ tone: "success", message: "Invitation sent." });
        } catch (error) {
            setFeedback({ tone: "error", message: errorMessage(error) });
        } finally {
            request.current = false;
            setPending(false);
        }
    }

    return (
        <>
            {shown ? (
                <form
                    className="resource-form invite-form"
                    noValidate
                    onSubmit={send}
                >
                    <h2>Invite a participant</h2>
                    <fieldset disabled={pending}>
                        <FormField
                            label="Email address"
                            name="recipientEmail"
                            type="email"
                            autoComplete="email"
                            error={emailError}
                            autoFocus
                        />
                        <div className="form-grid">
                            <label className="field">
                                Session role
                                <select name="role" defaultValue="COLLABORATOR">
                                    {Object.entries(invitationRoles).map(
                                        ([role, label]) => (
                                            <option key={role} value={role}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </label>
                            <label className="field">
                                Invite expires in
                                <select name="validity" defaultValue="24">
                                    <option value="1">1 hour</option>
                                    <option value="24">24 hours</option>
                                    <option value="72">3 days</option>
                                </select>
                            </label>
                        </div>
                    </fieldset>
                    <div className="form-actions">
                        <Button
                            className="secondary"
                            disabled={pending}
                            onClick={() => {
                                setShown(false);
                                setEmailError(undefined);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" pending={pending}>
                            {pending ? "Sending…" : "Send invitation"}
                        </Button>
                    </div>
                </form>
            ) : (
                <Button onClick={() => setShown(true)}>
                    <MailPlus size={17} aria-hidden="true" /> Invite participant
                </Button>
            )}
            {feedback && (
                <ActionToast
                    feedback={feedback}
                    onDismiss={() => setFeedback(undefined)}
                />
            )}
        </>
    );
}
