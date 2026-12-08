import { AdminPanel } from "../components/organisms/admin-panel";

export function UserManagement() {
    return (
        <div className="dashboard-content">
            <h1>User management</h1>
            <p className="subtitle">
                Review accounts and control workspace access.
            </p>
            <AdminPanel />
        </div>
    );
}
