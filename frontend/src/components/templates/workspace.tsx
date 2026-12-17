import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Code2, LayoutGrid, LogOut, Users } from "lucide-react";
import { Brand } from "../ui/brand";
import { Button } from "../ui/button";
import { errorMessage } from "../../lib/api";
import { useSession } from "../../stores/session";

export function Workspace({ admin }: { admin: boolean }) {
    const user = useSession((state) => state.user);
    const signOut = useSession((state) => state.signOut);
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
        <div className="shell">
            <aside className="sidebar">
                <Brand />
                <nav aria-label={admin ? "Administration" : "Workspace"}>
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
                    {admin && (
                        <NavLink to="/admin/users">
                            <Users size={17} />
                            User management
                        </NavLink>
                    )}
                </nav>
                <div className="identity">
                    <span>{user?.displayName.slice(0, 2).toUpperCase()}</span>
                    <div>
                        <strong>{user?.displayName}</strong>
                        <small>
                            {admin ? "Administrator" : "Workspace member"}
                        </small>
                    </div>
                </div>
            </aside>
            <main className="workspace">
                <header>
                    <span className="workspace-label">
                        {admin ? "Administration" : "Workspace"}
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
