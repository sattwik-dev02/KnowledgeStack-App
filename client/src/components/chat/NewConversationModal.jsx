
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

import {
    X,
    FileText,
    Search,
    LoaderCircle,
    MessageSquare,
    Check
} from "lucide-react";


const NewConversationModal = ({
    isOpen,
    documents,
    loading,
    creating,
    onClose,
    onCreate
}) => {

    const [conversationTitle, setConversationTitle] = useState("");
    const [selectedDocumentIds, setSelectedDocumentIds] = useState([]);
    const [search, setSearch] = useState("");

    // Reset selection whenever modal opens
    useEffect(() => {
        if (isOpen) {
            setConversationTitle("");
            setSelectedDocumentIds([]);
            setSearch("");
        }
    }, [isOpen]);

    // Escape key
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !creating) {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, creating, onClose]);

    if (!isOpen) return null;

    const readyDocuments = documents.filter(
        document => document.status === "ready"
    );

    const filteredDocuments = readyDocuments.filter(
        document =>
            document.originalName
                ?.toLowerCase()
                .includes(search.toLowerCase())
    );

    const toggleDocument = (documentId) => {
        setSelectedDocumentIds(previous => {

            if (previous.includes(documentId)) {
                return previous.filter(id => id !== documentId);
            }

            if (previous.length >= 10) {
                return previous;
            }

            return [...previous, documentId];
        });
    };


    const handleCreate = () => {
        const title = conversationTitle.trim();

        if (!title) {
            toast.error("Please enter a conversation title.");
            return;
        }

        if (!selectedDocumentIds.length) {
            toast.error("Please select at least one document.");
            return;
        }

        if (creating) return;

        onCreate({
            title,
            documentIds: selectedDocumentIds
        });
    };


    return createPortal(

        <div
            className="
                fixed inset-0 z-[100]
                flex items-center justify-center
                bg-slate-950/50 backdrop-blur-sm
                p-3 sm:p-5
            "
            onMouseDown={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !creating
                ) {
                    onClose();
                }
            }}
        >

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="new-conversation-title"
                className="
                    w-full max-w-lg
                    max-h-[90dvh]
                    flex flex-col
                    bg-white
                    rounded-2xl
                    shadow-2xl
                    overflow-hidden
                "
            >

                {/* Header */}
                <div className="
                    flex items-start justify-between
                    gap-3 p-5
                    border-b border-slate-100
                ">

                    <div className="flex items-start gap-3">

                        <div className="
                            w-11 h-11 shrink-0
                            flex items-center justify-center
                            rounded-xl
                            bg-emerald-50
                            text-emerald-600
                        ">
                            <MessageSquare size={22} />
                        </div>

                        <div>
                            <h2
                                id="new-conversation-title"
                                className="text-lg font-semibold text-slate-800"
                            >
                                New Conversation
                            </h2>

                            <p className="text-sm text-slate-400 mt-1">
                                Select documents to start chatting.
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={creating}
                        aria-label="Close"
                        className="
                            p-2 rounded-lg
                            text-slate-400
                            hover:bg-slate-100
                            transition cursor-pointer
                        "
                    >
                        <X size={19} />
                    </button>

                </div>

                {/* Conversation Title */}
                <div className="px-5 pt-4">

                    <label
                        htmlFor="conversation-title"
                        className="block text-sm font-medium text-slate-700 mb-2"
                    >
                        Conversation Title
                    </label>

                    <input
                        id="conversation-title"
                        type="text"
                        value={conversationTitle}
                        onChange={(e) => setConversationTitle(e.target.value)}
                        placeholder="e.g. Java StringBuffer Concepts"
                        maxLength={80}
                        disabled={creating}
                        className="
                            w-full
                            px-4 py-3
                            rounded-xl
                            border border-slate-200
                            text-sm text-slate-700
                            placeholder:text-slate-400
                            outline-none
                            focus:border-emerald-400
                            focus:ring-2 focus:ring-emerald-100
                            transition
                            disabled:opacity-60
                        "
                    />

                    <div className="flex justify-end mt-1">
                        <span className="text-xs text-slate-400">
                            {conversationTitle.length}/80
                        </span>
                    </div>

                </div>

                {/* Search and selection count */}
                <div className="px-5 pt-4 pb-3">

                    <div className="
                        flex items-center gap-2
                        px-3 py-2.5
                        border border-slate-200
                        rounded-xl
                        focus-within:border-emerald-400
                    ">
                        <Search size={17} className="text-slate-400" />

                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search uploaded documents..."
                            className="w-full outline-none text-sm text-slate-700"
                        />
                    </div>

                    <div className="
                        flex items-center justify-between
                        mt-3
                    ">
                        <span className="text-xs text-slate-500">
                            Select up to 10 documents
                        </span>

                        <span className="text-xs font-semibold text-emerald-600">
                            {selectedDocumentIds.length}/10 selected
                        </span>
                    </div>

                </div>


                {/* Document list */}
                <div className="
                    flex-1 min-h-0
                    overflow-y-auto
                    px-5 pb-4
                ">

                    {loading ? (

                        <div className="flex flex-col items-center py-12">
                            <LoaderCircle
                                size={25}
                                className="animate-spin text-emerald-500"
                            />

                            <p className="text-sm text-slate-400 mt-3">
                                Loading documents...
                            </p>
                        </div>

                    ) : filteredDocuments.length === 0 ? (

                        <div className="flex flex-col items-center py-12 text-center">

                            <FileText
                                size={32}
                                className="text-slate-300 mb-3"
                            />

                            <p className="text-sm font-medium text-slate-600">
                                No ready documents found
                            </p>

                            <p className="text-xs text-slate-400 mt-1">
                                Upload and process a document first.
                            </p>

                        </div>

                    ) : (

                        <div className="space-y-2">

                            {filteredDocuments.map(document => {

                                const selected =
                                    selectedDocumentIds.includes(document._id);

                                const disabled =
                                    !selectedDocumentIds.includes(document._id) &&
                                    selectedDocumentIds.length >= 10;

                                return (

                                    <button
                                        key={document._id}
                                        type="button"
                                        disabled={disabled || creating}
                                        onClick={() =>
                                            toggleDocument(document._id)
                                        }
                                        className={`
                                            w-full
                                            flex items-center
                                            justify-between gap-3
                                            p-3 rounded-xl
                                            border text-left
                                            transition

                                            ${selected
                                                ? "border-emerald-300 bg-emerald-50"
                                                : "border-slate-200 hover:border-emerald-200 hover:bg-slate-50"
                                            }

                                            disabled:opacity-50
                                        `}
                                    >

                                        <div className="flex items-center gap-3 min-w-0">

                                            <FileText
                                                size={20}
                                                className="text-emerald-600 shrink-0"
                                            />

                                            <div className="min-w-0">

                                                <p className="text-sm font-medium text-slate-700 truncate">
                                                    {document.originalName}
                                                </p>

                                                <p className="text-xs text-slate-400 mt-1">
                                                    Ready to chat
                                                </p>

                                            </div>

                                        </div>

                                        <div className={`
                                            w-5 h-5 shrink-0
                                            rounded-md
                                            border
                                            flex items-center justify-center
                                            ${selected
                                                ? "bg-emerald-500 border-emerald-500 text-white"
                                                : "border-slate-300 bg-white"
                                            }
                                        `}>
                                            {selected && <Check size={14} />}
                                        </div>

                                    </button>
                                );
                            })}

                        </div>

                    )}

                </div>


                {/* Footer */}
                <div className="
                    flex items-center justify-between
                    gap-3 p-5
                    border-t border-slate-100
                    bg-slate-50/70
                ">

                    <p className="text-xs text-slate-400">
                        {selectedDocumentIds.length} selected
                    </p>

                    <button
                        type="button"
                        onClick={handleCreate}
                        disabled={
                            selectedDocumentIds.length === 0 ||
                            creating
                        }
                        className="
                            flex items-center justify-center gap-2
                            px-5 py-2.5
                            rounded-xl
                            bg-emerald-500
                            hover:bg-emerald-600
                            text-white text-sm font-medium
                            transition
                            disabled:opacity-50
                            disabled:cursor-not-allowed cursor-pointer
                        "
                    >

                        {creating ? (
                            <>
                                <LoaderCircle size={16} className="animate-spin" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <MessageSquare size={16} />
                                Create Conversation
                            </>
                        )}

                    </button>

                </div>

            </div>

        </div>,

        document.body
    );
};

export default NewConversationModal;
