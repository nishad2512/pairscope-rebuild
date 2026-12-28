import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

export function StatusBadge({
    tone = "neutral",
    children,
}: {
    tone?: BadgeTone;
    children: ReactNode;
}) {
    return (
        <span className="status-badge" data-tone={tone}>
            {children}
        </span>
    );
}
