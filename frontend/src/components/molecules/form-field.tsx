import type { ComponentProps } from "react";

export function FormField({
    label,
    ...props
}: ComponentProps<"input"> & { label: string }) {
    return (
        <label className="field">
            <span>{label}</span>
            <input required {...props} />
        </label>
    );
}
