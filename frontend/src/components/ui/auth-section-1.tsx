import { GrainGradient } from "@paper-design/shaders-react";
import { ArrowUpRight, Braces } from "lucide-react";
import type { ReactNode } from "react";

export default function AuthSectionOne({ children }: { children: ReactNode }) {
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
    ).matches;
    const webgl = document.createElement("canvas").getContext("webgl2");
    const canAnimate = Boolean(webgl);
    webgl?.getExtension("WEBGL_lose_context")?.loseContext();
    return (
        <main className="auth-layout">
            <section className="form-panel">
                <div className="brand">
                    <span>
                        <Braces size={20} />
                    </span>
                    PairScope
                </div>
                {children}
                <p className="panel-footer">
                    <span /> A workspace for pair programming
                </p>
            </section>
            <aside className="art-panel" aria-label="PairScope">
                <div className="shader" aria-hidden="true">
                    {canAnimate && (
                        <GrainGradient
                            speed={reducedMotion ? 0 : 0.65}
                            scale={1}
                            softness={0.5}
                            intensity={0.55}
                            noise={0.27}
                            shape="corners"
                            frame={2854.5}
                            colors={[
                                "#fff3cc",
                                "#ff7a19",
                                "#f34a00",
                                "#ffe0a0",
                            ]}
                            colorBack="#1c0b08"
                            className="size-full"
                        />
                    )}
                </div>
                <div className="art-content">
                    <div className="art-label">
                        <span /> PAIRSCOPE / TOGETHER
                    </div>
                    <div>
                        <h2>
                            Think fast.
                            <br />
                            Build together.
                        </h2>
                        <p>Better code starts with a second perspective.</p>
                    </div>
                    <div className="art-footer">
                        <span>THE PAIR PROGRAMMING WORKSPACE</span>
                        <ArrowUpRight size={20} />
                    </div>
                </div>
            </aside>
        </main>
    );
}
