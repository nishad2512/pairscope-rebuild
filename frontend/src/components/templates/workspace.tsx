import { matchPath, NavLink, Outlet, useLocation } from "react-router-dom";
import { Building2, Code2, LayoutGrid, Settings, Users } from "lucide-react";
import { Brand } from "../ui/brand";
import { WorkspacePicker } from "../organisms/workspace-picker";
import { useWorkspace } from "../../stores/workspace";
import { currentUserId } from "../../lib/api";
import { useSession } from "../../stores/session";

const pageTitles = [
    ["/dashboard", "Overview"],
    ["/sessions", "Sessions"],
    ["/sessions/new", "Create session"],
    ["/sessions/:sessionId/edit", "Edit session"],
    ["/sessions/:sessionId", "Session details"],
    ["/organization/settings", "Settings"],
    ["/admin", "Admin overview"],
    ["/admin/users", "User management"],
] as const;

export function Workspace({ admin }: { admin: boolean }) {
    const user = useSession((state) => state.user);
    const { organization, themes } = useWorkspace();
    const org = admin ? null : organization;
    const { pathname } = useLocation();
    const pageTitle =
        pageTitles.find(([path]) => matchPath(path, pathname))?.[1] ??
        "Overview";

    return (
        <div
            className="shell"
            data-theme={org ? (themes[org.id] ?? "forest") : undefined}
        >
            <aside className="sidebar">
                {org ? (
                    <div className="sidebar-organization">
                        <Building2 size={19} />
                        <div>
                            <strong>{org.name}</strong>
                            <small>Organization workspace</small>
                        </div>
                    </div>
                ) : (
                    <Brand />
                )}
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
                    {admin && (
                        <NavLink to="/admin/users">
                            <Users size={17} />
                            User management
                        </NavLink>
                    )}
                </nav>
                <div className="sidebar-account">
                    {org && org.ownerId === currentUserId() && (
                        <nav aria-label="Workspace settings">
                            <NavLink to="/organization/settings">
                                <Settings size={17} />
                                Settings
                            </NavLink>
                        </nav>
                    )}
                    {user && <WorkspacePicker user={user} admin={admin} />}
                </div>
            </aside>
            <main className="workspace">
                <header>
                    <span className="workspace-label">{pageTitle}</span>
                </header>
                <Outlet />
            </main>
        </div>
    );
}
