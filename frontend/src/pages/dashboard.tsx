import { NavLink } from "react-router-dom";
import { ArrowUpRight, Code2, Users } from "lucide-react";
import { useWorkspace } from "../stores/workspace";
import { useSession } from "../stores/session";

export function Dashboard({ admin = false }: { admin?: boolean }) {
    const user = useSession((state) => state.user);
    const organization = useWorkspace((state) => state.organization);
    const org = admin ? null : organization;
    return (
        <div className="dashboard-content">
            <h1>
                {admin
                    ? "Admin overview"
                    : (org?.name ??
                      `Welcome, ${user?.displayName.split(" ")[0]}`)}
            </h1>
            <p className="subtitle">
                {admin
                    ? "Manage access to the PairScope workspace."
                    : org
                      ? "Organization workspace"
                      : "Pick up your pair programming work here."}
            </p>
            <section className="feature-panel">
                <div className="feature-pair" aria-hidden="true">
                    <span>A</span>
                    <span>B</span>
                </div>
                <div className="feature-icon">
                    {admin ? <Users /> : <Code2 />}
                </div>
                <h2>
                    {admin
                        ? "User management"
                        : org
                          ? "Organization sessions"
                          : "Recent sessions"}
                </h2>
                <p>
                    {admin
                        ? "Review accounts, block access, or revoke sessions."
                        : org
                          ? "See the pairing sessions in your organization."
                          : "See the pairing sessions you’ve participated in."}
                </p>
                {!admin && (
                    <NavLink to="/sessions" className="action">
                        View sessions <ArrowUpRight size={16} />
                    </NavLink>
                )}
                {admin && (
                    <NavLink to="/admin/users" className="action">
                        Manage users <ArrowUpRight size={16} />
                    </NavLink>
                )}
            </section>
            {org && (
                <section className="account-detail">
                    <h2>Organization</h2>
                    <dl>
                        <dt>Slug</dt>
                        <dd>{org.slug}</dd>
                        <dt>Plan</dt>
                        <dd>{org.tier ?? "Free"}</dd>
                    </dl>
                </section>
            )}
            {!admin && !org && (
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
