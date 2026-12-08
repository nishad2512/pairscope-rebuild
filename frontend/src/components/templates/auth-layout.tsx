import type { ReactNode } from "react";
import { Brand } from "../ui/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="auth-layout">
            <header className="auth-header">
                <Brand />
            </header>
            <section className="form-panel">{children}</section>
            <aside
                className="pair-preview"
                aria-label="Pair programming preview"
            >
                <div className="preview-copy">
                    <h2>
                        One editor.
                        <br />
                        Two perspectives.
                    </h2>
                    <p>Work through the next change together.</p>
                </div>
                <div className="preview-editor" aria-hidden="true">
                    <div className="preview-bar">
                        <span>session.ts</span>
                        <span>Alex · Sam</span>
                    </div>
                    <pre>
                        <span>01</span> <b>export const</b> session = &#123;
                        {"\n"}
                        <span>02</span> mode: <em>"pair"</em>,{"\n"}
                        <span>03</span> branch: <em>"main"</em>,{"\n"}
                        <span>04</span> &#125;;
                    </pre>
                    <span className="preview-cursor">Sam</span>
                </div>
            </aside>
        </main>
    );
}
