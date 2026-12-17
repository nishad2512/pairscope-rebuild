import { useEffect, useId, useRef } from "react";
import { Button } from "../ui/button";

export function ConfirmAction({
    title,
    description,
    confirmLabel,
    onCancel,
    onConfirm,
}: {
    title: string;
    description: string;
    confirmLabel: string;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const element = dialog.current;
        if (element && !element.open) element.showModal();
        return () => element?.close();
    }, []);

    return (
        <dialog
            ref={dialog}
            className="confirm-action"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onClose={onCancel}
        >
            <h2 id={titleId}>{title}</h2>
            <p id={descriptionId}>{description}</p>
            <div className="confirm-action-buttons">
                <Button
                    className="secondary"
                    autoFocus
                    onClick={() => dialog.current?.close()}
                >
                    Cancel
                </Button>
                <Button
                    onClick={() => {
                        dialog.current?.close();
                        onConfirm();
                    }}
                >
                    {confirmLabel}
                </Button>
            </div>
        </dialog>
    );
}
