import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { authApi, errorMessage, type User } from "../../lib/api";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";

export function AuthForm({ onSuccess }: { onSuccess: (user: User) => void }) {
    const [mode, setMode] = useState<"login" | "signup">("signup");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const signup = mode === "signup";

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        if (signup && values.password !== values.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            onSuccess(await authApi.authenticate(mode, values));
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="auth-body">
            <p className="eyebrow">{signup ? "GET STARTED" : "WELCOME BACK"}</p>
            <h1>{signup ? "Create an account" : "Log in to PairScope"}</h1>
            <p className="subtitle">
                {signup
                    ? "Your next coding session starts here."
                    : "Pick up where you left off."}
            </p>
            <form key={mode} onSubmit={submit} className="auth-form">
                {signup && (
                    <FormField
                        label="Display name"
                        name="name"
                        autoComplete="nickname"
                        minLength={3}
                        maxLength={20}
                        placeholder="Alex Morgan"
                    />
                )}
                <FormField
                    label="Email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                />
                <FormField
                    label="Password"
                    name="password"
                    type="password"
                    autoComplete={signup ? "new-password" : "current-password"}
                    minLength={signup ? 8 : undefined}
                    maxLength={signup ? 64 : undefined}
                    placeholder={
                        signup ? "At least 8 characters" : "Enter your password"
                    }
                />
                {signup && (
                    <FormField
                        label="Confirm password"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                    />
                )}
                {error && (
                    <p role="alert" className="error">
                        {error}
                    </p>
                )}
                <Button type="submit" disabled={busy}>
                    {busy
                        ? "Please wait…"
                        : signup
                          ? "Create account"
                          : "Log in"}
                    <ArrowRight size={17} />
                </Button>
            </form>
            <p className="switch">
                {signup ? "Already have an account?" : "New to PairScope?"}{" "}
                <button
                    disabled={busy}
                    onClick={() => {
                        setMode(signup ? "login" : "signup");
                        setError("");
                    }}
                >
                    {signup ? "Log in" : "Create an account"}
                </button>
            </p>
        </div>
    );
}
