import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AuthSectionOne from "./components/ui/auth-section-1";
import { AuthForm } from "./components/organisms/auth-form";
import { AccountPage } from "./pages/account-page";
import { authApi, type User } from "./lib/api";
import "./styles.css";

function App() {
    const [user, setUser] = useState<User | null | undefined>();
    useEffect(() => {
        const endSession = () => setUser(null);
        window.addEventListener("pairscope:session-ended", endSession);
        authApi.profile().then(setUser).catch(endSession);
        return () =>
            window.removeEventListener("pairscope:session-ended", endSession);
    }, []);
    if (user) return <AccountPage user={user} onLogout={() => setUser(null)} />;
    return (
        <AuthSectionOne>
            {user === undefined ? (
                <p className="auth-body" role="status">
                    Loading PairScope…
                </p>
            ) : (
                <AuthForm onSuccess={setUser} />
            )}
        </AuthSectionOne>
    );
}

createRoot(document.getElementById("root")!).render(<App />);
