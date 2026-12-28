import { Link, useParams } from "react-router-dom";
import { SessionJoinForm } from "../components/organisms/session-join-form";
import { Brand } from "../components/ui/brand";

export function JoinSession() {
    const { token = "" } = useParams();

    return (
        <main className="join-layout">
            <header className="auth-header">
                <Link to="/">
                    <Brand />
                </Link>
            </header>
            <section className="join-card">
                {token ? (
                    <>
                        <h1>Join session</h1>
                        <p className="subtitle">
                            Enter the display name you’d like to use in this
                            PairScope session.
                        </p>
                        <SessionJoinForm token={token} />
                    </>
                ) : (
                    <>
                        <h1>Invalid invitation link</h1>
                        <p className="subtitle">
                            This invitation link is missing a valid token. Check
                            the URL or ask the host for a new link.
                        </p>
                        <div className="form-actions join-actions">
                            <Link to="/login" className="action">
                                Go to sign in
                            </Link>
                        </div>
                    </>
                )}
            </section>
        </main>
    );
}
