import type { ComponentProps } from "react";

export function Skeleton({ className = "", ...props }: ComponentProps<"span">) {
    return (
        <span
            {...props}
            className={`skeleton ${className}`}
            aria-hidden="true"
        />
    );
}
