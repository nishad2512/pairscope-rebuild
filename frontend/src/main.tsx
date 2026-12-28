import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthLayout from "./components/templates/auth-layout";
import { AuthForm } from "./components/organisms/auth-form";
import { UserManagement } from "./pages/user-management";
import { SessionCreate, SessionDetails, SessionList } from "./pages/sessions";
import { JoinSession } from "./pages/join-session";
import { OrganizationSettings } from "./pages/organization-settings";
import { Dashboard } from "./pages/dashboard";
import { Workspace } from "./components/templates/workspace";
import { useSession } from "./stores/session";
import "@fontsource-variable/geist";
import "./styles.css";
import "./workspace.css";

function App() {
    const { user, loading, restore, signIn, clear } = useSession();
    useEffect(() => {
        window.addEventListener("pairscope:session-ended", clear);
        void restore();
        return () =>
            window.removeEventListener("pairscope:session-ended", clear);
    }, [restore, clear]);

    if (loading)
        return (
            <main className="loading" role="status">
                Loading PairScope…
            </main>
        );
    const home = user?.role === "admin" ? "/admin" : "/dashboard";
    function auth(mode: "login" | "signup", admin = false) {
        if (user && (!admin || user.role === "admin"))
            return <Navigate to={home} replace />;
        return (
            <AuthLayout>
                <AuthForm
                    key={admin ? "admin" : mode}
                    mode={mode}
                    admin={admin}
                    onSuccess={signIn}
                />
            </AuthLayout>
        );
    }

    return (
        <Routes>
            <Route path="/login" element={auth("login")} />
            <Route path="/signup" element={auth("signup")} />
            <Route path="/admin/login" element={auth("login", true)} />
            <Route path="/join/:token" element={<JoinSession />} />
            <Route
                element={
                    user ? (
                        <Workspace admin={false} />
                    ) : (
                        <Navigate to="/login" replace />
                    )
                }
            >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route
                    path="/organization/settings"
                    element={<OrganizationSettings />}
                />
                <Route path="/sessions" element={<SessionList />} />
                <Route path="/sessions/new" element={<SessionCreate />} />
                <Route
                    path="/sessions/:sessionId"
                    element={<SessionDetails key="session-details" />}
                />
                <Route
                    path="/sessions/:sessionId/edit"
                    element={<SessionDetails key="session-edit" edit />}
                />
            </Route>
            <Route
                path="/admin"
                element={
                    user?.role === "admin" ? (
                        <Workspace admin />
                    ) : (
                        <Navigate to="/admin/login" replace />
                    )
                }
            >
                <Route index element={<Dashboard admin />} />
                <Route path="users" element={<UserManagement />} />
            </Route>
            <Route
                path="*"
                element={<Navigate to={user ? home : "/login"} replace />}
            />
        </Routes>
    );
}

createRoot(document.getElementById("root")!).render(
    <BrowserRouter>
        <App />
    </BrowserRouter>,
);
