import type { ReactNode } from "react";
import { Brand } from "../ui/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="auth-layout">
            <header className="auth-header">
                <Brand />
            </header>
            <div className="auth-grid" aria-hidden="true">
                <span className="grid-mark grid-mark-left">A</span>
                <span className="grid-mark grid-mark-right">B</span>
            </div>
            <section className="form-panel">{children}</section>
        </main>
    );
}
