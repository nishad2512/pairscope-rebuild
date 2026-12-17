import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../../lib/api";
import { sessionsApi, type PairSession } from "../../lib/workspace-api";
import {
    validateSession,
    type SessionInput,
} from "../../validators/session.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";

function localTime(value?: string | null) {
    if (!value) return "";
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16);
}

export function SessionForm({
    session,
    orgId = null,
}: {
    session?: PairSession;
    orgId?: string | null;
}) {
    const navigate = useNavigate();
    const request = useRef<{ payload: string; key: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const initial = {
        title: session?.title ?? "",
        description: session?.description ?? "",
        language: session?.language ?? "",
        sessionType: session?.sessionType ?? "COLLABORATION",
        scheduledAt: localTime(session?.scheduledAt),
        expiresAt: localTime(session?.expiresAt),
    };

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        const changed = (field: keyof SessionInput) =>
            !session || values[field] !== initial[field];
        setError("");
        setErrors({});
        const result = validateSession(values, changed);
        if (!result.success) {
            const issues = Object.fromEntries(
                result.error.issues.map((issue) => [
                    String(issue.path[0]),
                    issue.message,
                ]),
            );
            setErrors(issues);
            const field = form.elements.namedItem(Object.keys(issues)[0]);
            if (field instanceof HTMLElement)
                requestAnimationFrame(() => field.focus());
            return;
        }

        setBusy(true);
        try {
            let saved: PairSession;
            if (session) {
                const updates = Object.fromEntries(
                    Object.entries(result.data).filter(([field]) =>
                        changed(field as keyof SessionInput),
                    ),
                );
                if (!Object.keys(updates).length) {
                    setError("Change at least one field before saving.");
                    return;
                }
                saved = await sessionsApi.update(session.id, updates);
            } else {
                const payload = JSON.stringify([result.data, orgId]);
                if (request.current?.payload !== payload)
                    request.current = { payload, key: crypto.randomUUID() };
                saved = await sessionsApi.create(
                    result.data,
                    request.current.key,
                    orgId,
                );
            }
            navigate(`/sessions/${saved.id}`);
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="resource-form" noValidate onSubmit={submit}>
            <div className="form-grid">
                <FormField
                    name="title"
                    label="Session title"
                    defaultValue={initial.title}
                    error={errors.title}
                    placeholder="Review the API together"
                />
                <FormField
                    name="language"
                    label="Language"
                    defaultValue={initial.language}
                    error={errors.language}
                    placeholder="TypeScript"
                />
                <label className="field">
                    Session type
                    <select
                        name="sessionType"
                        defaultValue={initial.sessionType}
                    >
                        <option value="COLLABORATION">Collaboration</option>
                        <option value="INTERVIEW">Interview</option>
                    </select>
                </label>
                <FormField
                    name="scheduledAt"
                    label="Scheduled start (optional)"
                    type="datetime-local"
                    defaultValue={initial.scheduledAt}
                    error={errors.scheduledAt}
                    aria-required={false}
                />
                <FormField
                    name="expiresAt"
                    label="Expiration (optional)"
                    type="datetime-local"
                    defaultValue={initial.expiresAt}
                    error={errors.expiresAt}
                    aria-required={false}
                />
            </div>
            <label className="field">
                Description (optional)
                <textarea
                    name="description"
                    rows={4}
                    defaultValue={initial.description}
                    aria-invalid={!!errors.description}
                    aria-describedby={
                        errors.description ? "description-error" : undefined
                    }
                />
            </label>
            {errors.description && (
                <p id="description-error" className="field-error">
                    {errors.description}
                </p>
            )}
            {error && (
                <p className="error" role="alert">
                    {error}
                </p>
            )}
            <div className="form-actions">
                <Link
                    className="action secondary"
                    to={session ? `/sessions/${session.id}` : "/sessions"}
                >
                    Cancel
                </Link>
                <Button type="submit" disabled={busy}>
                    {busy
                        ? "Saving…"
                        : session
                          ? "Save changes"
                          : "Create session"}
                </Button>
            </div>
        </form>
    );
}
