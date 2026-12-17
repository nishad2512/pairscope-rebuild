import { useId, type ComponentProps } from "react";

export function FormField({
    label,
    id,
    error,
    ...props
}: ComponentProps<"input"> & { label: string; error?: string }) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    return (
        <div className="field">
            <label htmlFor={fieldId}>{label}</label>
            <input
                {...props}
                id={fieldId}
                aria-required={props["aria-required"] ?? true}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
            />
            {error && (
                <span id={errorId} className="field-error">
                    {error}
                </span>
            )}
        </div>
    );
}
