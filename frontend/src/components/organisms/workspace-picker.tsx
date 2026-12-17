import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import {
    Building2,
    ChevronUp,
    LogOut,
    Plus,
    Settings,
    UserRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import type { User } from "../../lib/api";
import { currentUserId, errorMessage } from "../../lib/api";
import { useResource } from "../../lib/use-resource";
import { organizationsApi, type Organization } from "../../lib/workspace-api";
import { useWorkspace } from "../../stores/workspace";
import { organizationSchema } from "../../validators/organization.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { useSession } from "../../stores/session";

function WorkspaceOptions({ close }: { close: () => void }) {
    const [retry, setRetry] = useState(0);
    const [created, setCreated] = useState<Organization[]>([]);
    const load = useCallback(
        (signal: AbortSignal) => {
            void retry;
            return organizationsApi.list(signal);
        },
        [retry],
    );
    const { data, error } = useResource(load);
    const organizations = [
        ...new Map(
            [...(data ?? []), ...created].map((org) => [org.id, org]),
        ).values(),
    ];
    const [creating, setCreating] = useState(false);
    const [busy, setBusy] = useState(false);
    const [formError, setFormError] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const pending = useRef<{ payload: string; key: string } | null>(null);
    const navigate = useNavigate();
    const current = useWorkspace((state) => state.organization);
    const selectOrganization = useWorkspace(
        (state) => state.selectOrganization,
    );

    function select(organization: Organization | null) {
        selectOrganization(organization);
        close();
        navigate("/dashboard");
    }

    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        setFormError("");
        const result = organizationSchema.safeParse(
            Object.fromEntries(new FormData(form)),
        );
        if (!result.success) {
            setErrors(
                Object.fromEntries(
                    result.error.issues.map((issue) => [
                        String(issue.path[0]),
                        issue.message,
                    ]),
                ),
            );
            const field = form.elements.namedItem(
                String(result.error.issues[0]?.path[0]),
            );
            if (field instanceof HTMLElement)
                requestAnimationFrame(() => field.focus());
            return;
        }
        setErrors({});
        setBusy(true);
        try {
            const payload = JSON.stringify(result.data);
            if (pending.current?.payload !== payload)
                pending.current = { payload, key: crypto.randomUUID() };
            const org = await organizationsApi.create(
                result.data,
                pending.current.key,
            );
            setCreated((current) => [...current, org]);
            setCreating(false);
            select(org);
        } catch (failure) {
            setFormError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <div className="picker-heading">
                <h2>Switch workspace</h2>
            </div>
            <button
                className="picker-option"
                disabled={busy}
                onClick={() => select(null)}
                aria-pressed={!current}
            >
                <UserRound size={18} />
                Personal workspace
            </button>
            {error ? (
                <div className="picker-feedback">
                    <p role="alert">{error}</p>
                    <Button
                        className="secondary"
                        onClick={() => setRetry((value) => value + 1)}
                    >
                        Retry
                    </Button>
                </div>
            ) : !data && !created.length ? (
                <div className="picker-skeleton" role="status">
                    <span className="sr-only">Loading organizations…</span>
                    <Skeleton />
                    <Skeleton />
                </div>
            ) : (
                organizations.map((org) => (
                    <button
                        className="picker-option"
                        disabled={busy}
                        onClick={() => select(org)}
                        key={org.id}
                        aria-pressed={current?.id === org.id}
                    >
                        <Building2 size={18} />
                        {org.name}
                    </button>
                ))
            )}
            {!creating ? (
                <button
                    className="picker-option picker-create"
                    onClick={() => setCreating(true)}
                >
                    <Plus size={18} />
                    Create organization
                </button>
            ) : (
                <form className="picker-form" noValidate onSubmit={create}>
                    <h3>Create organization</h3>
                    <FormField
                        label="Organization name"
                        name="name"
                        error={errors.name}
                    />
                    <FormField
                        label="Slug"
                        name="slug"
                        placeholder="product-team"
                        error={errors.slug}
                    />
                    {formError && (
                        <p className="error" role="alert">
                            {formError}
                        </p>
                    )}
                    <div className="form-actions">
                        <Button
                            className="secondary"
                            disabled={busy}
                            onClick={() => {
                                setCreating(false);
                                setErrors({});
                                setFormError("");
                            }}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" pending={busy}>
                            {busy ? "Creating…" : "Create organization"}
                        </Button>
                    </div>
                </form>
            )}
        </>
    );
}

export function WorkspacePicker({
    user,
    admin = false,
}: {
    user: User;
    admin?: boolean;
}) {
    const menu = useRef<HTMLDivElement>(null);
    const menuId = useId();
    const [open, setOpen] = useState(false);
    const [visited, setVisited] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const organization = useWorkspace((state) => state.organization);
    const signOut = useSession((state) => state.signOut);

    async function logout() {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            await signOut();
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="workspace-picker">
            <button
                type="button"
                className="identity picker-trigger"
                popoverTarget={menuId}
                aria-expanded={open}
                aria-controls={menuId}
            >
                <span>{user.displayName.slice(0, 2).toUpperCase()}</span>
                <div>
                    <strong>{user.displayName}</strong>
                    <small>
                        {admin
                            ? "Administrator"
                            : (organization?.name ?? "Personal workspace")}
                    </small>
                </div>
                <ChevronUp size={16} aria-hidden="true" />
            </button>
            <div
                id={menuId}
                ref={menu}
                popover="auto"
                className="workspace-popover"
                aria-label="Account and workspaces"
                onToggle={(event) => {
                    const active = event.newState === "open";
                    setOpen(active);
                    if (active) setVisited(true);
                }}
            >
                <header className="popover-profile">
                    <strong>{user.displayName}</strong>
                    <small>{user.email}</small>
                </header>
                {visited && !admin && (
                    <section className="popover-section">
                        <WorkspaceOptions
                            close={() => menu.current?.hidePopover()}
                        />
                    </section>
                )}
                {organization &&
                    !admin &&
                    organization.ownerId === currentUserId() && (
                        <Link
                            className="picker-option popover-settings"
                            to="/organization/settings"
                            onClick={() => menu.current?.hidePopover()}
                        >
                            <Settings size={16} />
                            Organization settings
                        </Link>
                    )}
                <div className="popover-signout">
                    {error && (
                        <p role="alert" className="field-error">
                            {error}
                        </p>
                    )}
                    <Button
                        className="signout-action"
                        onClick={() => void logout()}
                        pending={busy}
                    >
                        {!busy && <LogOut size={16} />}{" "}
                        {busy ? "Signing out…" : "Sign out"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
