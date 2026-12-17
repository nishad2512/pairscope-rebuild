import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Code2, LayoutGrid, LogOut, Settings, Users } from "lucide-react";
import { Brand } from "../ui/brand";
import { Button } from "../ui/button";
import { WorkspacePicker } from "../organisms/workspace-picker";
import { useWorkspace } from "../../stores/workspace";
import { currentUserId, errorMessage } from "../../lib/api";
import { useSession } from "../../stores/session";

export function Workspace({ admin }: { admin: boolean }) {
    const user = useSession((state) => state.user);
    const signOut = useSession((state) => state.signOut);
    const { organization, themes } = useWorkspace();
    const org = admin ? null : organization;
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function logout() {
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
        <div
            className="shell"
            data-theme={org ? (themes[org.id] ?? "forest") : undefined}
        >
            <aside className="sidebar">
                <Brand />
                <nav
                    aria-label={
                        admin
                            ? "Administration"
                            : (org?.name ?? "Personal workspace")
                    }
                >
                    <NavLink end to={admin ? "/admin" : "/dashboard"}>
                        <LayoutGrid size={17} />
                        Overview
                    </NavLink>
                    {!admin && (
                        <NavLink to="/sessions">
                            <Code2 size={17} />
                            Sessions
                        </NavLink>
                    )}
                    {org && org.ownerId === currentUserId() && (
                        <NavLink to="/organization/settings">
                            <Settings size={17} />
                            Organization settings
                        </NavLink>
                    )}
                    {admin && (
                        <NavLink to="/admin/users">
                            <Users size={17} />
                            User management
                        </NavLink>
                    )}
                </nav>
                {!admin && user ? (
                    <WorkspacePicker user={user} />
                ) : (
                    <div className="identity">
                        <span>
                            {user?.displayName.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                            <strong>{user?.displayName}</strong>
                            <small>
                                {admin ? "Administrator" : "Workspace member"}
                            </small>
                        </div>
                    </div>
                )}
            </aside>
            <main className="workspace">
                <header>
                    <span className="workspace-label">
                        {admin
                            ? "Administration"
                            : (org?.name ?? "Personal workspace")}
                    </span>
                    <Button
                        className="secondary"
                        disabled={busy}
                        onClick={() => void logout()}
                    >
                        <LogOut size={15} />
                        Sign out
                    </Button>
                </header>
                {error && (
                    <p className="error" role="alert">
                        {error}
                    </p>
                )}
                <Outlet />
            </main>
        </div>
    );
}
