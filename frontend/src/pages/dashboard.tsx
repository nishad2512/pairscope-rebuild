import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { ArrowUpRight, Code2, LayoutGrid, LogOut, Users } from "lucide-react";
import { Brand } from "../components/ui/auth-section-1";
import { Button } from "../components/ui/button";
import { errorMessage } from "../lib/api";
import { useSession } from "../stores/session";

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
                    <span>{admin ? "Administration" : "Your workspace"}</span>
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

export function Dashboard({ admin = false }: { admin?: boolean }) {
    const user = useSession((state) => state.user);
    return (
        <div className="dashboard-content">
            <h1>
                {admin
                    ? "Admin overview"
                    : `Welcome, ${user?.displayName.split(" ")[0]}`}
            </h1>
            <p className="subtitle">
                {admin
                    ? "Manage access to the PairScope workspace."
                    : "A place for your pair programming sessions."}
            </p>
            <section className="feature-panel">
                <div className="feature-icon">
                    {admin ? <Users /> : <Code2 />}
                </div>
                <h2>{admin ? "User management" : "Recent sessions"}</h2>
                <p>
                    {admin
                        ? "Review accounts, block access, or revoke sessions."
                        : "Session history will appear here when pairing is available."}
                </p>
                {admin && (
                    <NavLink to="/admin/users" className="action">
                        Manage users <ArrowUpRight size={16} />
                    </NavLink>
                )}
            </section>
            {!admin && (
                <section className="account-detail">
                    <h2>Your account</h2>
                    <dl>
                        <dt>Email</dt>
                        <dd>{user?.email}</dd>
                        <dt>Plan</dt>
                        <dd>{user?.tier ?? "Free"}</dd>
                    </dl>
                </section>
            )}
        </div>
    );
}
