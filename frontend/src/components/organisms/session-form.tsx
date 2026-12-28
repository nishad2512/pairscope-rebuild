import { useRef, useState, type FormEvent } from "react";
import {
    CalendarClock,
    Clock,
    Code2,
    MessageSquareCode,
    Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../../lib/api";
import { displayDate, formatLabel } from "../../lib/format";
import {
    sessionsApi,
    type PairSession,
    type SessionType,
} from "../../lib/workspace-api";
import {
    validateSession,
    type SessionInput,
} from "../../validators/session.validator";
import { FormField } from "../molecules/form-field";
import { sessionStatusTone } from "../molecules/session-card";
import { Button } from "../ui/button";
import { StatusBadge } from "../ui/status-badge";

const popularLanguages = [
    "TypeScript",
    "JavaScript",
    "Python",
    "Go",
    "Java",
    "Rust",
    "C++",
];

const sessionTypeOptions: Array<{
    value: SessionType;
    title: string;
    description: string;
}> = [
    {
        value: "COLLABORATION",
        title: "Collaboration",
        description: "Pair program or debug together in real time.",
    },
    {
        value: "INTERVIEW",
        title: "Interview",
        description: "Run a structured technical interview with roles.",
    },
];

function localTime(value?: string | null) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16);
}

export function SessionForm({
    session,
    orgId = null,
    workspaceName,
}: {
    session?: PairSession;
    orgId?: string | null;
    workspaceName?: string;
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

    const [draft, setDraft] = useState(initial);

    const previewStatus = session
        ? session.status
        : draft.scheduledAt
          ? "SCHEDULED"
          : "LIVE";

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
        <div className="session-editor-layout">
            <form
                className="session-editor-card"
                noValidate
                onSubmit={submit}
            >
                <div className="form-section">
                    <div className="form-section-header">
                        <h2>Session details</h2>
                        <p>Give participants clear context before they join.</p>
                    </div>

                    <div className="field-with-counter">
                        <FormField
                            name="title"
                            label="Session title"
                            value={draft.title}
                            onChange={(event) =>
                                setDraft((prev) => ({
                                    ...prev,
                                    title: event.target.value,
                                }))
                            }
                            error={errors.title}
                            placeholder="Review the API authentication flow"
                            maxLength={100}
                        />
                        <span className="char-counter" aria-hidden="true">
                            {draft.title.trim().length}/100
                        </span>
                    </div>

                    <fieldset className="field type-fieldset">
                        <legend>Session type</legend>
                        <div className="type-choice-grid">
                            {sessionTypeOptions.map((option) => {
                                const selected =
                                    draft.sessionType === option.value;
                                const Icon =
                                    option.value === "INTERVIEW"
                                        ? MessageSquareCode
                                        : Users;
                                return (
                                    <label
                                        key={option.value}
                                        className="type-choice"
                                        data-selected={selected}
                                    >
                                        <input
                                            type="radio"
                                            name="sessionType"
                                            value={option.value}
                                            checked={selected}
                                            onChange={() =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    sessionType: option.value,
                                                }))
                                            }
                                            className="sr-only"
                                        />
                                        <span
                                            className="type-choice-icon"
                                            aria-hidden="true"
                                        >
                                            <Icon size={17} />
                                        </span>
                                        <span className="type-choice-copy">
                                            <strong>{option.title}</strong>
                                            <small>{option.description}</small>
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    </fieldset>

                    <div className="language-field-group">
                        <FormField
                            name="language"
                            label="Language"
                            value={draft.language}
                            onChange={(event) =>
                                setDraft((prev) => ({
                                    ...prev,
                                    language: event.target.value,
                                }))
                            }
                            error={errors.language}
                            placeholder="TypeScript"
                            maxLength={50}
                        />
                        <div
                            className="language-chips"
                            role="group"
                            aria-label="Popular languages"
                        >
                            {popularLanguages.map((language) => {
                                const active =
                                    draft.language.trim().toLowerCase() ===
                                    language.toLowerCase();
                                return (
                                    <button
                                        key={language}
                                        type="button"
                                        className="lang-chip"
                                        aria-pressed={active}
                                        onClick={() =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                language,
                                            }))
                                        }
                                    >
                                        {language}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="field-with-counter">
                        <label className="field">
                            Description (optional)
                            <textarea
                                name="description"
                                rows={4}
                                value={draft.description}
                                maxLength={1000}
                                onChange={(event) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        description: event.target.value,
                                    }))
                                }
                                placeholder="Outline the problem, agenda, or expectations for this session."
                                aria-invalid={!!errors.description}
                                aria-describedby={
                                    errors.description
                                        ? "description-error"
                                        : undefined
                                }
                            />
                        </label>
                        <span className="char-counter" aria-hidden="true">
                            {draft.description.trim().length}/1000
                        </span>
                        {errors.description && (
                            <span id="description-error" className="field-error">
                                {errors.description}
                            </span>
                        )}
                    </div>
                </div>

                <div className="form-section form-section-bordered">
                    <div className="form-section-header">
                        <h2>Schedule</h2>
                        <p>
                            Optional timing controls. Leave start time blank to
                            open the session immediately.
                        </p>
                    </div>
                    <div className="form-grid">
                        <div className="field-with-hint">
                            <FormField
                                name="scheduledAt"
                                label="Scheduled start (optional)"
                                type="datetime-local"
                                value={draft.scheduledAt}
                                onChange={(event) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        scheduledAt: event.target.value,
                                    }))
                                }
                                error={errors.scheduledAt}
                                aria-required={false}
                            />
                            <span className="field-hint">
                                {draft.scheduledAt
                                    ? "Starts as Scheduled until opened."
                                    : "Starts Live as soon as you create it."}
                            </span>
                        </div>
                        <div className="field-with-hint">
                            <FormField
                                name="expiresAt"
                                label="Expiration (optional)"
                                type="datetime-local"
                                value={draft.expiresAt}
                                onChange={(event) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        expiresAt: event.target.value,
                                    }))
                                }
                                error={errors.expiresAt}
                                aria-required={false}
                            />
                            <span className="field-hint">
                                Must be later than the start time.
                            </span>
                        </div>
                    </div>
                </div>

                {error && (
                    <p className="error" role="alert">
                        {error}
                    </p>
                )}

                <div className="form-footer-bar">
                    <Link
                        className="action secondary"
                        to={session ? `/sessions/${session.id}` : "/sessions"}
                    >
                        Cancel
                    </Link>
                    <Button type="submit" pending={busy}>
                        {busy
                            ? session
                                ? "Saving changes…"
                                : "Creating session…"
                            : session
                              ? "Save changes"
                              : "Create session"}
                    </Button>
                </div>
            </form>

            <aside className="session-editor-aside" aria-label="Session preview">
                <div className="preview-panel">
                    <div className="preview-panel-header">
                        <h2>Card preview</h2>
                        <span className="session-meta-chip">
                            {workspaceName ?? "Personal workspace"}
                        </span>
                    </div>

                    <div className="resource-card session-card preview-card">
                        <div className="resource-card-top">
                            <span
                                className="session-card-icon"
                                aria-hidden="true"
                            >
                                <Code2 size={18} />
                            </span>
                            <StatusBadge
                                tone={sessionStatusTone(previewStatus)}
                            >
                                {formatLabel(previewStatus)}
                            </StatusBadge>
                        </div>
                        <div className="session-card-body">
                            <h2>
                                {draft.title.trim() || "Untitled session"}
                            </h2>
                            <p className="session-card-description">
                                {draft.description.trim() ||
                                    "Your session description will appear here."}
                            </p>
                            <p className="session-card-meta">
                                <span>
                                    {draft.language.trim() || "Language"}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{formatLabel(draft.sessionType)}</span>
                            </p>
                        </div>
                        <div className="resource-card-top session-card-footer">
                            <span className="session-card-date">
                                <CalendarClock size={14} aria-hidden="true" />
                                {draft.scheduledAt
                                    ? displayDate(
                                          new Date(
                                              draft.scheduledAt,
                                          ).toISOString(),
                                      )
                                    : session
                                      ? displayDate(session.createdAt)
                                      : "Starts immediately"}
                            </span>
                        </div>
                    </div>

                    {session ? (
                        <dl className="aside-meta-list">
                            <div>
                                <dt>Created</dt>
                                <dd>{displayDate(session.createdAt)}</dd>
                            </div>
                            <div>
                                <dt>Last updated</dt>
                                <dd>{displayDate(session.updatedAt)}</dd>
                            </div>
                            <div>
                                <dt>Expiration</dt>
                                <dd>
                                    {draft.expiresAt
                                        ? displayDate(
                                              new Date(
                                                  draft.expiresAt,
                                              ).toISOString(),
                                          )
                                        : "None"}
                                </dd>
                            </div>
                        </dl>
                    ) : (
                        <ul className="aside-notes">
                            <li>
                                <Clock size={15} aria-hidden="true" />
                                Leave the start time empty to launch the session
                                live right away.
                            </li>
                            <li>
                                <Users size={15} aria-hidden="true" />
                                You join automatically as the owner and can
                                invite participants by email or link.
                            </li>
                        </ul>
                    )}
                </div>
            </aside>
        </div>
    );
}
