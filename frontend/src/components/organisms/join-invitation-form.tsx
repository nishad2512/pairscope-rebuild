import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage, type User } from "../../lib/api";
import { invitationsApi } from "../../lib/workspace-api";
import { useGuestSession } from "../../stores/guest";
import { guestNameSchema } from "../../validators/invitation.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";

export function JoinInvitationForm({
    token,
    user,
}: {
    token: string;
    user: User | null;
}) {
    const navigate = useNavigate();
    const setGrant = useGuestSession((state) => state.setGrant);
    const request = useRef(false);
    const [pending, setPending] = useState(false);
    const [nameError, setNameError] = useState<string>();
    const [error, setError] = useState<string>();

    async function join(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (request.current) return;
        setError(undefined);
        setNameError(undefined);

        let displayName: string | undefined;
        if (!user) {
            const nameField =
                event.currentTarget.elements.namedItem("displayName");
            if (!(nameField instanceof HTMLInputElement)) return;
            const name = guestNameSchema.safeParse(nameField.value);
            if (!name.success) {
                setNameError(name.error.issues[0]?.message);
                nameField.focus();
                return;
            }
            displayName = name.data;
        }

        request.current = true;
        setPending(true);
        try {
            const { participant, accessToken } = await invitationsApi.redeem(
                token,
                displayName,
            );
            if (accessToken) {
                setGrant({ sessionId: participant.sessionId, accessToken });
                navigate(`/guest/sessions/${participant.sessionId}`, {
                    replace: true,
                });
            } else {
                navigate(`/sessions/${participant.sessionId}`, {
                    replace: true,
                });
            }
        } catch (failure) {
            setError(errorMessage(failure));
            setPending(false);
            request.current = false;
        }
    }

    return (
        <form className="join-form" noValidate onSubmit={join}>
            {user ? (
                <div className="join-account">
                    <strong>{user.displayName}</strong>
                    <span>{user.email}</span>
                </div>
            ) : (
                <FormField
                    name="displayName"
                    label="Your display name"
                    autoComplete="name"
                    error={nameError}
                    disabled={pending}
                />
            )}
            {error && (
                <p className="error" role="alert">
                    {error}
                </p>
            )}
            <Button type="submit" pending={pending}>
                {pending ? "Joining…" : user ? "Join session" : "Join as guest"}
            </Button>
            {!user && !pending && (
                <Link
                    to="/login"
                    replace
                    state={{ invitationToken: token }}
                    className="back-link"
                >
                    Sign in to join with your account
                </Link>
            )}
        </form>
    );
}
