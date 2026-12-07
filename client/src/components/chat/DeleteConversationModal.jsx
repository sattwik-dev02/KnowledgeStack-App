
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import {
    AlertTriangle,
    Trash2,
    X,
    LoaderCircle
} from "lucide-react";

const DeleteConversationModal = ({
    isOpen,
    conversationTitle,
    loading,
    onCancel,
    onConfirm
}) => {
    const cancelButtonRef = useRef(null);

    // Handle Escape key and initial focus
    useEffect(() => {
        if (!isOpen) return;

        cancelButtonRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !loading) {
                onCancel();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, loading, onCancel]);

    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-[3px] p-4"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !loading
                ) {
                    onCancel();
                }
            }}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-modal-title"
                aria-describedby="delete-modal-description"
                className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 animate-in fade-in zoom-in-95 duration-200"
            >

                {/* Close button */}
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={loading}
                    aria-label="Close dialog"
                    className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition disabled:opacity-40 cursor-pointer"
                >
                    <X size={19} />
                </button>


                {/* Modal icon */}
                <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mb-5">
                    <AlertTriangle
                        size={24}
                        className="text-red-500"
                    />
                </div>


                {/* Modal content */}
                <div className="space-y-2">

                    <h2
                        id="delete-modal-title"
                        className="text-lg font-semibold text-slate-800"
                    >
                        Delete Conversation?
                    </h2>

                    <p className="text-sm text-slate-500 leading-6">
                        Are you sure you want to delete{" "}
                        <span className="font-semibold text-slate-700">
                            "{conversationTitle || "this conversation"}"
                        </span>
                        ?
                    </p>

                    <p
                        id="delete-modal-description"
                        className="text-sm text-slate-500 leading-6"
                    >
                        This will permanently delete this conversation
                        and all its messages. This action cannot be undone.
                    </p>

                </div>


                {/* Action buttons */}
                <div className="flex items-center justify-end gap-3 mt-7">

                    <button
                        ref={cancelButtonRef}
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50 cursor-pointer"
                    >
                        Cancel
                    </button>


                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition disabled:opacity-60 cursor-pointer"
                    >

                        {loading ? (
                            <>
                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />
                                Deleting...
                            </>
                        ) : (
                            <>
                                <Trash2 size={16} />
                                Delete Conversation
                            </>
                        )}

                    </button>

                </div>

            </div>
        </div>,
        document.body
    );
};

export default DeleteConversationModal;
