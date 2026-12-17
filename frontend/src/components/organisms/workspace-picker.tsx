import { useEffect, useRef, useState, type FormEvent } from "react";
import { Building2, ChevronUp, Plus, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { User } from "../../lib/api";
import { errorMessage } from "../../lib/api";
import { useResource } from "../../lib/use-resource";
import { organizationsApi, type Organization } from "../../lib/workspace-api";
import { useWorkspace } from "../../stores/workspace";
import { organizationSchema } from "../../validators/organization.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";

function WorkspaceOptions({ close }: { close: () => void }) {
    const { data, error } = useResource(organizationsApi.list);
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
            select(
                await organizationsApi.create(result.data, pending.current.key),
            );
        } catch (failure) {
            setFormError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <div className="picker-heading">
                <h2 id="workspace-heading">Switch workspace</h2>
                <Button className="secondary" onClick={close}>
                    Close
                </Button>
            </div>
            <button
                className="picker-option"
                onClick={() => select(null)}
                aria-pressed={!current}
            >
                <UserRound size={18} />
                Personal workspace
            </button>
            {error ? (
                <p className="error" role="alert">
                    {error}
                </p>
            ) : !data ? (
                <p role="status">Loading organizations…</p>
            ) : (
                data.map((org) => (
                    <button
                        className="picker-option"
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
                    <Button type="submit" disabled={busy}>
                        {busy ? "Creating…" : "Create organization"}
                    </Button>
                </form>
            )}
        </>
    );
}

export function WorkspacePicker({ user }: { user: User }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);
    const organization = useWorkspace((state) => state.organization);
    useEffect(() => {
        if (open && !dialog.current?.open) dialog.current?.showModal();
    }, [open]);

    return (
        <div className="workspace-picker">
            <button
                className="identity picker-trigger"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen(true)}
            >
                <span>{user.displayName.slice(0, 2).toUpperCase()}</span>
                <div>
                    <strong>{user.displayName}</strong>
                    <small>{organization?.name ?? "Personal workspace"}</small>
                </div>
                <ChevronUp size={16} />
            </button>
            <dialog
                ref={dialog}
                className="workspace-dialog"
                aria-labelledby="workspace-heading"
                onClose={() => setOpen(false)}
            >
                {open && (
                    <WorkspaceOptions close={() => dialog.current?.close()} />
                )}
            </dialog>
        </div>
    );
}
