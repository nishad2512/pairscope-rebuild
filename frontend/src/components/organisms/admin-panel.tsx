import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { adminApi, errorMessage, type AdminUser } from "../../lib/api";
import { AdminUserRow, type UserAction } from "../molecules/admin-user-row";
import { ConfirmAction } from "../molecules/confirm-action";
import { ActionToast, type ActionFeedback } from "../ui/action-toast";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";

const pageSize = 20;

export function AdminPanel() {
    const [offset, setOffset] = useState(0);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [retry, setRetry] = useState(0);
    const [pending, setPending] = useState<{
        id: string;
        action: UserAction;
    }>();
    const [confirmation, setConfirmation] = useState<{
        user: AdminUser;
        action: UserAction;
    }>();
    const [listError, setListError] = useState("");
    const [feedback, setFeedback] = useState<ActionFeedback>();

    useEffect(() => {
        const request = new AbortController();
        adminApi
            .list(offset, pageSize, request.signal)
            .then(
                (rows) => {
                    if (!request.signal.aborted) setUsers(rows);
                },
                (failure) => {
                    if (!request.signal.aborted)
                        setListError(errorMessage(failure));
                },
            )
            .finally(() => {
                if (!request.signal.aborted) setLoading(false);
            });
        return () => request.abort();
    }, [offset, retry]);

    function loadPage(next: number) {
        setLoading(true);
        setListError("");
        setFeedback(undefined);
        if (next === offset) setRetry((value) => value + 1);
        else setOffset(next);
    }

    async function update(user: AdminUser, action: UserAction) {
        if (pending) return;
        setPending({ id: user.id, action });
        setFeedback(undefined);
        try {
            if (action === "revoke") {
                await adminApi.revoke(user.id);
                setFeedback({
                    tone: "success",
                    message: `Revoked sessions for ${user.displayName}.`,
                });
            } else {
                const updated = await adminApi.setBlocked(
                    user.id,
                    !user.isBlocked,
                );
                setUsers((rows) =>
                    rows.map((row) => (row.id === user.id ? updated : row)),
                );
                setFeedback({
                    tone: "success",
                    message: `${user.displayName} was ${updated.isBlocked ? "blocked" : "unblocked"}.`,
                });
            }
        } catch (failure) {
            setFeedback({ tone: "error", message: errorMessage(failure) });
        } finally {
            setPending(undefined);
        }
    }

    const confirmLabel =
        confirmation?.action === "revoke"
            ? "Revoke sessions"
            : confirmation?.user.isBlocked
              ? "Unblock user"
              : "Block user";

    return (
        <section className="admin-directory" aria-label="User accounts">
            {confirmation && (
                <ConfirmAction
                    title={`${confirmLabel}?`}
                    description={confirmation.user.email}
                    confirmLabel={confirmLabel}
                    onCancel={() => setConfirmation(undefined)}
                    onConfirm={() => {
                        setConfirmation(undefined);
                        void update(confirmation.user, confirmation.action);
                    }}
                />
            )}
            {feedback && (
                <ActionToast
                    feedback={feedback}
                    onDismiss={() => setFeedback(undefined)}
                />
            )}
            <div className="admin-table-scroll">
                <table aria-busy={loading}>
                    <caption className="sr-only">User accounts</caption>
                    <thead>
                        <tr>
                            <th scope="col">User</th>
                            <th scope="col">Role</th>
                            <th scope="col">Status</th>
                            <th scope="col">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 5 }, (_, index) => (
                                <tr key={index} aria-hidden="true">
                                    {Array.from({ length: 4 }, (_, column) => (
                                        <td key={column}>
                                            <Skeleton />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : listError ? (
                            <tr>
                                <td colSpan={4}>
                                    <div
                                        className="directory-empty"
                                        role="alert"
                                    >
                                        <strong>Couldn’t load users</strong>
                                        <p>{listError}</p>
                                        <Button
                                            className="secondary"
                                            onClick={() => loadPage(offset)}
                                        >
                                            Retry
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ) : users.length ? (
                            users.map((user) => (
                                <AdminUserRow
                                    key={user.id}
                                    user={user}
                                    pending={
                                        pending?.id === user.id
                                            ? pending.action
                                            : undefined
                                    }
                                    locked={!!pending}
                                    onAction={(user, action) =>
                                        setConfirmation({ user, action })
                                    }
                                />
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4}>
                                    <div className="directory-empty">
                                        <Users size={20} />
                                        <strong>No users on this page</strong>
                                        <p>
                                            {offset
                                                ? "Go to the previous page to see more accounts."
                                                : "Accounts will appear here when users sign up."}
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <footer className="directory-footer">
                <span role="status">
                    {loading
                        ? "Loading users…"
                        : listError
                          ? "Users unavailable"
                          : users.length
                            ? `Showing ${offset + 1}–${offset + users.length}`
                            : "No users to show"}
                </span>
                <div>
                    <Button
                        className="secondary"
                        disabled={!offset || loading || !!pending}
                        onClick={() => loadPage(offset - pageSize)}
                    >
                        <ChevronLeft size={16} />
                        Previous
                    </Button>
                    <Button
                        className="secondary"
                        disabled={
                            users.length < pageSize ||
                            loading ||
                            !!pending ||
                            !!listError
                        }
                        onClick={() => loadPage(offset + pageSize)}
                    >
                        Next
                        <ChevronRight size={16} />
                    </Button>
                </div>
            </footer>
        </section>
    );
}
