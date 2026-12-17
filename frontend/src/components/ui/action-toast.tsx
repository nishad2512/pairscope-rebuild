import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, X } from "lucide-react";

export interface ActionFeedback {
    message: string;
    tone: "success" | "error";
}

export function ActionToast({
    feedback,
    onDismiss,
}: {
    feedback: ActionFeedback;
    onDismiss: () => void;
}) {
    const Icon = feedback.tone === "success" ? CircleCheck : CircleAlert;

    return createPortal(
        <div
            className="action-toast"
            data-tone={feedback.tone}
            onAnimationEnd={onDismiss}
        >
            <Icon size={18} aria-hidden="true" />
            <p role={feedback.tone === "error" ? "alert" : "status"}>
                {feedback.message}
            </p>
            <button
                type="button"
                aria-label="Dismiss notification"
                onClick={onDismiss}
            >
                <X size={17} aria-hidden="true" />
            </button>
        </div>,
        document.body,
    );
}
