import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";

export function Button({
    className = "",
    type = "button",
    pending = false,
    disabled,
    children,
    ...props
}: ComponentProps<"button"> & { pending?: boolean }) {
    return (
        <button
            {...props}
            type={type}
            className={`action ${className}`}
            disabled={disabled || pending}
            aria-busy={pending || undefined}
        >
            {pending && (
                <LoaderCircle
                    size={16}
                    className="button-spinner"
                    aria-hidden="true"
                />
            )}
            {children}
        </button>
    );
}
