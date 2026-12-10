import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { authApi, errorMessage, type User } from "../../lib/api";
import { loginSchema, signupSchema } from "../../validators/auth.validator";
import { FormField } from "../molecules/form-field";
import { Button } from "../ui/button";

export function AuthForm({
    onSuccess,
    mode,
    admin = false,
}: {
    onSuccess: (user: User) => void;
    mode: "login" | "signup";
    admin?: boolean;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const signup = mode === "signup";

    function clearFieldError(name: string) {
        setFieldErrors((current) => {
            if (
                !current[name] &&
                !(name === "password" && current.confirmPassword)
            )
                return current;
            return {
                ...current,
                [name]: "",
                ...(name === "password" ? { confirmPassword: "" } : {}),
            };
        });
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        setError("");
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        const result = (signup ? signupSchema : loginSchema).safeParse(values);
        if (!result.success) {
            const errors: Record<string, string> = {};
            for (const issue of result.error.issues) {
                const name = String(issue.path[0]);
                errors[name] ??= issue.message;
            }
            setFieldErrors(errors);
            const firstInvalid = form.elements.namedItem(
                Object.keys(errors)[0] ?? "",
            );
            if (firstInvalid instanceof HTMLInputElement) {
                requestAnimationFrame(() => firstInvalid.focus());
            }
            return;
        }
        setFieldErrors({});
        setBusy(true);
        try {
            onSuccess(await authApi.authenticate(mode, result.data, admin));
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="auth-body">
            <h1>
                {signup
                    ? "Create your account"
                    : admin
                      ? "Admin sign in"
                      : "Welcome back"}
            </h1>
            <p className="subtitle">
                {signup
                    ? "Get set up for your next pairing session."
                    : admin
                      ? "Use your PairScope administrator account."
                      : "Sign in to your PairScope workspace."}
            </p>
            <form noValidate key={mode} onSubmit={submit} className="auth-form">
                {signup && (
                    <FormField
                        label="Display name"
                        name="name"
                        error={fieldErrors.name}
                        onChange={() => clearFieldError("name")}
                        autoComplete="nickname"

                        placeholder="Alex Morgan"
                    />
                )}
                <FormField
                    label="Email"
                    name="email"
                    error={fieldErrors.email}
                    onChange={() => clearFieldError("email")}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                />
                <FormField
                    label="Password"
                    name="password"
                    error={fieldErrors.password}
                    onChange={() => clearFieldError("password")}
                    type="password"
                    autoComplete={signup ? "new-password" : "current-password"}

                    placeholder={
                        signup ? "At least 8 characters" : "Enter your password"
                    }
                />
                {signup && (
                    <FormField
                        label="Confirm password"
                        name="confirmPassword"
                        error={fieldErrors.confirmPassword}
                        onChange={() => clearFieldError("confirmPassword")}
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
            {!admin && (
                <p className="switch">
                    {signup ? "Already have an account?" : "New to PairScope?"}{" "}
                    <Link to={signup ? "/login" : "/signup"}>
                        {signup ? "Sign in" : "Create an account"}
                    </Link>
                </p>
            )}
            <Link
                className="portal-link"
                to={admin ? "/login" : "/admin/login"}
            >
                {admin ? "Back to workspace sign in" : "Admin sign in"}
            </Link>
        </div>
    );
}
