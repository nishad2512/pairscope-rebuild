import type { AdminUser } from "../../lib/api";
import { AccountStatus } from "../ui/account-status";
import { Button } from "../ui/button";

export type UserAction = "status" | "revoke";
export function AdminUserRow({
    user,
    pending,
    locked,
    onAction,
}: {
    user: AdminUser;
    pending?: UserAction;
    locked: boolean;
    onAction: (user: AdminUser, action: UserAction) => void;
}) {
    return (
        <tr>
            <th scope="row">
                <div className="admin-user-identity">
                    <span className="admin-user-avatar" aria-hidden="true">
                        {user.displayName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                        <strong>{user.displayName}</strong>
                        <small>{user.email}</small>
                    </div>
                </div>
            </th>
            <td>{user.role === "admin" ? "Admin" : "User"}</td>
            <td>
                <AccountStatus blocked={user.isBlocked} />
            </td>
            <td>
                {user.role === "user" && (
                    <div className="admin-row-actions">
                        <Button
                            className="secondary"
                            disabled={locked}
                            pending={pending === "status"}
                            onClick={() => onAction(user, "status")}
                        >
                            {pending === "status"
                                ? "Saving…"
                                : user.isBlocked
                                  ? "Unblock"
                                  : "Block"}
                        </Button>
                        <Button
                            className="secondary"
                            disabled={locked}
                            pending={pending === "revoke"}
                            onClick={() => onAction(user, "revoke")}
                        >
                            {pending === "revoke"
                                ? "Revoking…"
                                : "Revoke sessions"}
                        </Button>
                    </div>
                )}
            </td>
        </tr>
    );
}
