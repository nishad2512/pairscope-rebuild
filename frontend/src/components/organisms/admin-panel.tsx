import { AccountStatus } from "../ui/account-status";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { adminApi, errorMessage, type AdminUser } from "../../lib/api";

const pageSize = 20;

export function AdminPanel() {
    const [offset, setOffset] = useState(0);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let active = true;
        adminApi
            .list(offset, pageSize)
            .then((rows) => {
                if (active) setUsers(rows);
            })
            .catch((failure) => {
                if (active) setError(errorMessage(failure));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [offset]);

    function changePage(next: number) {
        setLoading(true);
        setError("");
        setNotice("");
        setOffset(next);
    }

    async function update(user: AdminUser, action: "status" | "revoke") {
        const label =
            action === "revoke"
                ? "Revoke sessions for"
                : user.isBlocked
                  ? "Unblock"
                  : "Block";
        if (!window.confirm(`${label} ${user.email}?`)) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            if (action === "revoke") await adminApi.revoke(user.id);
            else await adminApi.setBlocked(user.id, !user.isBlocked);
            setNotice(`${label} ${user.email} — done.`);
            if (action === "status")
                setUsers(await adminApi.list(offset, pageSize));
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="card">
            {error && (
                <p className="error" role="alert">
                    {error}
                </p>
            )}
            {notice && <p role="status">{notice}</p>}
            {loading ? (
                <p role="status">Loading users…</p>
            ) : (
                <div className="overflow-x-auto">
                    <table>
                        <thead>
                            <tr>
                                <th>User</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <tr key={user.id}>
                                    <td>
                                        <strong>{user.displayName}</strong>
                                        <br />
                                        <span>{user.email}</span>
                                    </td>
                                    <td>{user.role ?? "User"}</td>
                                    <td>
                                        <AccountStatus
                                            blocked={user.isBlocked}
                                        />
                                    </td>
                                    <td>
                                        {user.role === "user" && (
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    className="secondary"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        void update(
                                                            user,
                                                            "status",
                                                        )
                                                    }
                                                >
                                                    {user.isBlocked
                                                        ? "Unblock"
                                                        : "Block"}
                                                </Button>
                                                <Button
                                                    className="secondary"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        void update(
                                                            user,
                                                            "revoke",
                                                        )
                                                    }
                                                >
                                                    Revoke sessions
                                                </Button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {users.length === 0 && <p>No users on this page.</p>}
                </div>
            )}
            <div className="mt-4 flex gap-2">
                <Button
                    className="secondary"
                    disabled={!offset || loading || busy}
                    onClick={() => changePage(offset - pageSize)}
                >
                    Previous
                </Button>
                <Button
                    className="secondary"
                    disabled={users.length < pageSize || loading || busy}
                    onClick={() => changePage(offset + pageSize)}
                >
                    Next
                </Button>
            </div>
        </section>
    );
}
