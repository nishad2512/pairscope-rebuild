import { Braces, GitBranch } from "lucide-react";
import type { ReactNode } from "react";

export function Brand() {
    return (
        <div className="brand">
            <span>
                <Braces size={19} />
            </span>
            PairScope
        </div>
    );
}

export default function AuthSectionOne({ children }: { children: ReactNode }) {
    return (
        <main className="auth-layout">
            <section className="form-panel">
                <Brand />
                {children}
                <p className="panel-footer">Pair programming workspace</p>
            </section>
            <aside className="art-panel" aria-label="PairScope editor preview">
                <header className="art-head">
                    <GitBranch size={16} />
                    <span>PairScope / Workspace preview</span>
                </header>
                <div className="art-content">
                    <h2>
                        Good code
                        <br />
                        takes two.
                    </h2>
                    <p>
                        Share an editor and work through the hard parts
                        together.
                    </p>
                </div>
                <div className="editor" aria-hidden="true">
                    <div className="editor-bar">
                        <i />
                        <i />
                        <i />
                        <span>workspace.ts</span>
                        <span className="editor-live">2 collaborators</span>
                    </div>
                    <pre>
                        <span>01</span> <em>export const</em> workspace = &#123;
                        {"\n"}
                        <span>02</span> mode: <b>"pair"</b>,{"\n"}
                        <span>03</span> people: [<b>"Alex"</b>, <b>"Sam"</b>],
                        {"\n"}
                        <span>04</span> ready: <em>true</em>,{"\n"}
                        <span>05</span> &#125;;
                    </pre>
                    <div className="cursor-tag">Sam</div>
                </div>
            </aside>
        </main>
    );
}
