import { useMemo, useState } from "react";
import { Plus, MessageSquare, Search, Trash2, LoaderCircle, X, FileText, SquarePen } from "lucide-react";

const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const getDocumentLabel = (documentIds = []) => {

    if (!documentIds.length) {
        return "No documents";
    }

    // Handles populated Document objects
    const names = documentIds
        .filter(item => item && typeof item === "object")
        .map(item => item.originalName)
        .filter(Boolean);

    if (names.length) {
        return names.length > 1 ? `${names[0]} + ${names.length - 1} more` : names[0];
    }

    return `${documentIds.length} document(s)`;
};

const ConversationList = ({
    conversations,
    activeConversationId,
    onSelect,
    onNewConversation,
    onTitleEdit,
    onDelete,
    loading,
    creating,
    isOpen,
    onClose,
    hasMore = false,
    loadingMore = false,
    onLoadMore
}) => {

    const [search, setSearch] = useState("");

    const filteredConversations = useMemo(() => {

        return conversations.filter(conversation => {

            const documentNames = getDocumentLabel(conversation.documentIds);

            const searchText = [conversation.title, documentNames].join(" ").toLowerCase();

            return searchText.includes(search.toLowerCase());
        });

    }, [conversations, search]);

    return (

        <aside
            id="conversation-sidebar"
            aria-label="All conversations"
            className={`absolute inset-y-0 left-0 z-30 w-[min(85vw,280px)] bg-white border-r border-slate-200 flex flex-col min-h-0 shadow-xl transition-transform duration-300 ease-in-out md:relative md:inset-auto md:z-auto md:w-[275px] md:shadow-none md:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
        >

            {/* Header */}
            <div className="p-4 border-b border-slate-100 shrink-0">

                <div className="flex items-center justify-between mb-4">

                    <div>
                        <h3 className="font-semibold text-slate-800">Conversations</h3>
                        <p className="text-xs text-slate-400 mt-1">{conversations.length} loaded</p>
                    </div>

                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            onClick={() => onNewConversation(true)}
                            disabled={creating}
                            title="New conversation"
                            className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition disabled:opacity-50 cursor-pointer"
                        >
                            {creating ? (
                                <LoaderCircle size={18} className="animate-spin" />
                            ) : (
                                <Plus size={19} />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100"
                            aria-label="Close conversations"
                        >
                            <X size={19} />
                        </button>

                    </div>
                </div>

                {/* Search */}
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 focus-within:border-emerald-400">

                    <Search size={16} className="text-slate-400" />

                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search conversations..."
                        className="w-full text-sm outline-none bg-transparent text-slate-700"
                    />

                </div>

            </div>

            {/* Conversation list */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2">

                {loading ? (

                    <div className="flex justify-center py-10">
                        <LoaderCircle size={22} className="animate-spin text-emerald-500" />
                    </div>

                ) : filteredConversations.length === 0 ? (

                    <div className="flex flex-col items-center text-center py-10 px-3">

                        <MessageSquare size={30} className="text-slate-300 mb-3" />

                        <p className="text-sm font-medium text-slate-600">
                            {search ? "No matching conversations" : "No conversations yet"}
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                            Start a new conversation about your documents.
                        </p>

                    </div>

                ) : (

                    <div className="space-y-1">

                        {filteredConversations.map(conversation => {

                            const isActive = activeConversationId === conversation._id;

                            return (

                                <div
                                    key={conversation._id}
                                    onClick={() => onSelect(conversation._id)}
                                    className={`group flex items-start justify-between gap-2 p-3 rounded-xl cursor-pointer border transition-all ${isActive ? "bg-emerald-50 border-emerald-100" : "hover:bg-slate-50 border-transparent"}`}
                                >

                                    <div className="flex items-start gap-2 min-w-0">

                                        <MessageSquare
                                            size={17}
                                            className={`mt-1 shrink-0 ${isActive ? "text-emerald-600" : "text-slate-400"}`}
                                        />

                                        <div className="min-w-0">

                                            <h4 className={`text-sm font-medium truncate ${isActive ? "text-emerald-700" : "text-slate-700"}`}>
                                                {conversation.title || "New Conversation"}
                                            </h4>

                                            <div className="flex items-start gap-1 mt-1">

                                                <FileText size={12} className="text-slate-400 shrink-0 mt-0.5" />

                                                <span className="text-xs text-slate-400 line-clamp-1 break-all">
                                                    {getDocumentLabel(conversation.documentIds)}
                                                </span>

                                            </div>

                                            <p className="text-xs text-slate-400 mt-1">
                                                {formatDate(
                                                    conversation.lastMessageAt ||
                                                    conversation.updatedAt ||
                                                    conversation.createdAt
                                                )}
                                            </p>

                                        </div>

                                    </div>

                                    <div className="flex items-center justify-center gap-0.5">
                                        {/* Edit Title*/}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onTitleEdit(conversation);
                                            }}
                                            title="Edit Title"
                                            aria-label="Edit Title"
                                            className="p-1 shrink-0 text-slate-400 hover:text-blue-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition"
                                        >
                                            <SquarePen size={15} />
                                        </button>
                                        {/* Delete */}
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDelete(conversation._id);
                                            }}
                                            title="Delete conversation"
                                            aria-label="Delete conversation"
                                            className="p-1 shrink-0 text-slate-400 hover:text-red-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                    </div>

                )}

                {/* Load more pagination */}
                {hasMore && !loading && (
                    <button
                        type="button"
                        onClick={onLoadMore}
                        disabled={loadingMore}
                        className="w-full mt-3 py-2 text-sm font-medium text-emerald-600 hover:bg-emerald-50 rounded-lg disabled:opacity-50"
                    >
                        {loadingMore ? "Loading..." : "Load more"}
                    </button>
                )}

            </div>

        </aside>
    );
};

export default ConversationList;