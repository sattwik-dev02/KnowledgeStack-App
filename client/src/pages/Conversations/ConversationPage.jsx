import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Menu, BrainCircuit, Sparkles, FileText, LoaderCircle, MessageSquare } from "lucide-react";

import conversationService from "../../services/conversationService";
import documentService from "../../services/documentService";

import ConversationList from "../../components/chat/ConversationList";
import ChatMessage from "../../components/chat/ChatMessage";
import ChatComposer from "../../components/chat/ChatComposer";
import NewConversationModal from "../../components/chat/NewConversationModal";
import DeleteConversationModal from "../../components/chat/DeleteConversationModal";
import InputModal from "../../components/common/InputModal";

const PAGE_LIMIT = 20;

const ConversationPage = () => {

    // ========================================
    // CONVERSATION STATES
    // ========================================

    const [conversations, setConversations] = useState([]);
    const [activeConversationId, setActiveConversationId] = useState(null);
    const [conversationToDelete, setConversationToDelete] = useState(null);

    // ========================================
    // MESSAGE STATES
    // ========================================

    const [messages, setMessages] = useState([]);

    // ========================================
    // DOCUMENT STATES
    // ========================================

    const [documents, setDocuments] = useState([]);
    const [documentsLoaded, setDocumentsLoaded] = useState(false);

    // ========================================
    // MODAL STATES
    // ========================================

    const [isNewModalOpen, setIsNewModalOpen] = useState(false);
    const [isConversationListOpen, setIsConversationListOpen] = useState(false);
    const [editingConversation, setEditingConversation] = useState(null);
    const [renaming, setRenaming] = useState(false);

    // ========================================
    // LOADING STATES
    // ========================================

    const [loadingConversations, setLoadingConversations] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [loadingDocuments, setLoadingDocuments] = useState(false);
    const [creatingConversation, setCreatingConversation] = useState(false);
    const [deletingConversation, setDeletingConversation] = useState(false);
    const [sending, setSending] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);

    // ========================================
    // PAGINATION
    // ========================================

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Scroll reference
    const messagesEndRef = useRef(null);

    // ========================================
    // 1. LOAD ALL CONVERSATIONS
    // ========================================

    const loadConversations = useCallback(
        async (preferredConversationId = null) => {

            try {
                setLoadingConversations(true);

                const result = await conversationService.getAllConversations({ page: 1, limit: PAGE_LIMIT });

                const conversationList = result.conversations || [];

                setConversations(conversationList);
                setCurrentPage(1);
                setTotalPages(result.pagination?.totalPages || 1);

                // Preserve selected conversation if possible
                setActiveConversationId(currentId => {

                    const targetId = preferredConversationId || currentId;

                    const exists = conversationList.some(item => item._id === targetId);

                    if (exists) {
                        return targetId;
                    }

                    // Automatically select the most recent chat
                    return conversationList[0]?._id || null;
                });

            } catch (error) {

                console.error("Load conversations error:", error);

                toast.error(error.response?.data?.message || "Unable to load conversations.");

            } finally {
                setLoadingConversations(false);
            }

        },
        []
    );

    // Load conversations on page mount
    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    // ========================================
    // 2. LOAD MORE CONVERSATIONS
    // ========================================

    const handleLoadMore = async () => {

        if (loadingMore || currentPage >= totalPages) {
            return;
        }

        try {
            setLoadingMore(true);

            const nextPage = currentPage + 1;

            const result = await conversationService.getAllConversations({ page: nextPage, limit: PAGE_LIMIT });

            const newConversations = result.conversations || [];

            setConversations(previous => {

                const existingIds = new Set(previous.map(item => item._id));

                const uniqueNewConversations = newConversations.filter(item => !existingIds.has(item._id));

                return [...previous, ...uniqueNewConversations];
            });

            setCurrentPage(nextPage);

        } catch (error) {

            toast.error(error.response?.data?.message || "Unable to load more conversations.");

        } finally {
            setLoadingMore(false);
        }
    };

    // ========================================
    // 3. LOAD DOCUMENTS FOR NEW CONVERSATION
    // ========================================

    const handleOpenNewConversation = async () => {

        setIsNewModalOpen(true);

        if (documentsLoaded) return;

        try {
            setLoadingDocuments(true);

            const result = await documentService.getDocuments({ limit: 50 });
            console.log("Documents:", result);

            setDocuments(result || []);
            setDocumentsLoaded(true);

        } catch (error) {

            console.error("Load documents error:", error);

            toast.error(error.response?.data?.message || "Unable to load documents.");

        } finally {
            setLoadingDocuments(false);
        }
    };

    // ========================================
    // 4. CREATE NEW CONVERSATION
    // ========================================

    const handleCreateConversation = async ({ title, documentIds }) => {

        if (!title?.trim()) {
            toast.error("Please enter a conversation title.");
            return;
        }

        if (!documentIds?.length) {
            toast.error("Please select at least one document.");
            return;
        }

        try {
            setCreatingConversation(true);

            const result = await conversationService.createConversation({
                title: title.trim(),
                documentIds
            });

            const newConversation = result.conversation;

            setIsNewModalOpen(false);
            setIsConversationListOpen(false);

            // Refresh conversation list and select the new conversation
            await loadConversations(newConversation._id);

            toast.success("Conversation created successfully.");

        } catch (error) {
            console.error("Create conversation error:", error);

            toast.error(error.response?.data?.message || "Unable to create conversation.");

        } finally {
            setCreatingConversation(false);
        }
    };

    // ========================================
    // 5. LOAD CHAT HISTORY
    // ========================================

    useEffect(() => {

        if (!activeConversationId) {
            setMessages([]);
            return;
        }

        let cancelled = false;

        const loadMessages = async () => {

            try {
                setLoadingMessages(true);

                setMessages([]);

                const result = await conversationService.getConversationMessages(activeConversationId);

                if (!cancelled) {
                    setMessages(result.messages || []);
                }

            } catch (error) {

                if (!cancelled) {

                    console.error("Load chat history error:", error);

                    toast.error(error.response?.data?.message || "Unable to load chat history.");
                }

            } finally {

                if (!cancelled) {
                    setLoadingMessages(false);
                }

            }
        };

        loadMessages();

        return () => {
            cancelled = true;
        };

    }, [activeConversationId]);

    // ========================================
    // 6. SELECT CONVERSATION
    // ========================================

    const handleSelectConversation = (conversationId) => {

        setActiveConversationId(conversationId);

        // Close mobile drawer after selection
        setIsConversationListOpen(false);
    };

    // ========================================
    // 7. DELETE CONVERSATION
    // ========================================

    const handleDeleteConversation = (conversationId) => {

        const selectedConversation = conversations.find(item => item._id === conversationId);

        if (selectedConversation) {
            setConversationToDelete(selectedConversation);
        }
    };

    // Confirm deletion
    const confirmDeleteConversation = async () => {

        if (!conversationToDelete) return;

        const conversationId = conversationToDelete._id;

        try {
            setDeletingConversation(true);

            await conversationService.deleteConversation(conversationId);

            const remainingConversations = conversations.filter(item => item._id !== conversationId);

            setConversations(remainingConversations);

            if (activeConversationId === conversationId) {

                const nextConversation = remainingConversations[0];

                setMessages([]);

                setActiveConversationId(nextConversation?._id || null);
            }

            setConversationToDelete(null);

            toast.success("Conversation deleted successfully.");

        } catch (error) {

            toast.error(error.response?.data?.message || "Unable to delete conversation.");

        } finally {
            setDeletingConversation(false);
        }
    };

    // ========================================
    // 8. SEND MESSAGE
    // ========================================

    const handleSendMessage = async (question) => {

        if (!activeConversationId) {
            toast.error("Please create a conversation first.");
            return false;
        }

        const conversationId = activeConversationId;

        try {
            setSending(true);

            const result = await conversationService.sendMessage(conversationId, question);

            // Add persisted user and AI messages
            if (activeConversationId === conversationId) {

                setMessages(previous => [
                    ...previous,
                    result.userMessage,
                    result.assistantMessage
                ]);
            }

            // Refresh list to update title and last activity
            await loadConversations(conversationId);

            return true;

        } catch (error) {

            console.error("Send message error:", error);

            toast.error(error.response?.data?.message || "Unable to generate AI response.");

            // User question may already have been saved.
            try {

                const history = await conversationService.getConversationMessages(conversationId);

                if (activeConversationId === conversationId) {
                    setMessages(history.messages || []);
                }

            } catch {
                // Keep original error notification.
            }

            return false;

        } finally {
            setSending(false);
        }
    };

    // ========================================
    // 9. AUTO SCROLL MESSAGES
    // ========================================

    useEffect(() => {

        messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });

    }, [messages, sending]);

    // Renaming conversation
    const handleEditTitle = async (newTitle) => {
        if (!editingConversation) return;

        const trimmed = typeof newTitle === "string" ? newTitle.trim() : "";

        if (!trimmed) {
            toast.error("Title cannot be empty.");
            return;
        }

        // Nothing changed, so just close the modal
        if (trimmed === editingConversation.title) {
            setEditingConversation(null);
            return;
        }

        const conversationId = editingConversation._id;

        try {
            setRenaming(true);

            const result = await conversationService.renameConversation(conversationId, trimmed);

            // Use the server's value if it returns one, else the typed value
            const updatedTitle = result?.conversation?.title ?? trimmed;

            // This updates both the sidebar and the chat header,
            // since both read from `conversations`
            setConversations(previous =>
                previous.map(item =>
                    item._id === conversationId
                        ? { ...item, title: updatedTitle }
                        : item
                )
            );

            toast.success("Title updated successfully.");
            setEditingConversation(null);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to update title."
            );
        } finally {
            setRenaming(false);
        }
    };

    // ========================================
    // ACTIVE CONVERSATION DETAILS
    // ========================================

    const activeConversation = conversations.find(item => item._id === activeConversationId);

    const activeDocumentNames =
        activeConversation?.documentIds
            ?.map(document => document?.originalName)
            .filter(Boolean) || [];

    // ========================================
    // UI
    // ========================================

    return (

        <div className="flex flex-col gap-3.5 h-[calc(100dvh-120px)] min-h-[480px]">

            {/* =================================
                PAGE HEADER
            ================================== */}

            <header className="flex flex-wrap items-center justify-between gap-3 shrink-0">

                <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">Conversations</h1>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                        Continue your discussions across all documents.
                    </p>
                </div>

                {/* New conversation button */}
                <button
                    type="button"
                    onClick={handleOpenNewConversation}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium shadow-sm transition cursor-pointer"
                >
                    <Plus size={18} />
                    <span>New Conversation</span>
                </button>

            </header>

            {/* =================================
                MAIN CONVERSATION WORKSPACE
            ================================== */}

            <div className="relative isolate flex flex-1 min-h-0 w-full border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">

                {/* Conversation Sidebar */}
                <ConversationList
                    conversations={conversations}
                    activeConversationId={activeConversationId}
                    onSelect={handleSelectConversation}
                    onNewConversation={handleOpenNewConversation}
                    onTitleEdit={setEditingConversation}
                    onDelete={handleDeleteConversation}
                    loading={loadingConversations}
                    creating={creatingConversation}
                    isOpen={isConversationListOpen}
                    onClose={() => setIsConversationListOpen(false)}
                    hasMore={currentPage < totalPages}
                    loadingMore={loadingMore}
                    onLoadMore={handleLoadMore}
                />

                {/* Mobile Backdrop */}
                {isConversationListOpen && (
                    <button
                        type="button"
                        aria-label="Close conversation menu"
                        onClick={() => setIsConversationListOpen(false)}
                        className="absolute inset-0 z-20 bg-slate-900/30 backdrop-blur-[1px] md:hidden"
                    />
                )}

                {/* =================================
                    CHAT PANEL
                ================================== */}

                <main className="relative z-0 flex flex-col flex-1 min-w-0 min-h-0 bg-white">

                    {/* Chat Header */}
                    <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-2 border-b border-slate-100 shrink-0">

                        <div className="flex items-center gap-3 min-w-0">

                            {/* Mobile hamburger */}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsConversationListOpen(previous => !previous);
                                }}
                                aria-label="Toggle conversations"
                                aria-expanded={isConversationListOpen}
                                aria-controls="conversation-sidebar"
                                className="md:hidden flex items-center justify-center w-9 h-9 shrink-0 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-emerald-600"
                            >
                                <Menu size={20} />
                            </button>

                            <div className="min-w-0">

                                <h3 className="font-semibold text-slate-800 truncate">
                                    {activeConversation?.title || "Document Assistant"}
                                </h3>

                                <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-400">

                                    <FileText size={13} className="shrink-0" />

                                    <span className="truncate">
                                        {activeDocumentNames.length
                                            ? activeDocumentNames.join(", ")
                                            : activeConversation
                                                ? "Associated documents"
                                                : "Your AI learning workspace"}
                                    </span>

                                </div>

                            </div>

                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-emerald-600">
                            <BrainCircuit size={20} />
                            <span className="hidden sm:inline text-xs font-medium">KnowledgeStack AI</span>
                        </div>

                    </header>

                    {/* =================================
                        MESSAGE AREA
                    ================================== */}

                    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">

                        {/* No conversations available */}
                        {!activeConversationId && !loadingConversations && (

                            <div className="h-full flex flex-col items-center justify-center text-center px-5">

                                <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-5">
                                    <Sparkles size={30} className="text-emerald-500" />
                                </div>

                                <h3 className="text-lg font-semibold text-slate-800">Your AI Learning Assistant</h3>

                                <p className="text-sm text-slate-500 mt-2 max-w-md leading-6">
                                    Start a conversation with KnowledgeStack AI
                                    using your uploaded documents.
                                    Your previous discussions will appear here.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleOpenNewConversation}
                                    className="mt-5 flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer"
                                >
                                    <Plus size={17} />
                                    Start New Conversation
                                </button>

                            </div>

                        )}

                        {/* Loading chat history */}
                        {activeConversationId && loadingMessages && (

                            <div className="flex items-center justify-center h-full">
                                <LoaderCircle size={25} className="animate-spin text-emerald-500" />
                            </div>

                        )}

                        {/* Empty selected conversation */}
                        {activeConversationId && !loadingMessages && messages.length === 0 && (

                            <div className="h-full flex flex-col items-center justify-center text-center">

                                <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
                                    <MessageSquare size={27} className="text-emerald-500" />
                                </div>

                                <h3 className="font-semibold text-slate-800">Start asking questions</h3>

                                <p className="text-sm text-slate-400 mt-2 max-w-sm">
                                    Ask anything about the documents
                                    attached to this conversation.
                                </p>

                            </div>

                        )}

                        {/* Messages */}
                        {!loadingMessages && messages.map(message => (
                            <ChatMessage key={message._id} message={message} />
                        ))}

                        {/* AI loading */}
                        {sending && (

                            <div className="flex items-center gap-3 mb-5">

                                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                                    <BrainCircuit size={19} />
                                </div>

                                <div className="flex items-center gap-2 text-sm text-emerald-600">
                                    <LoaderCircle size={16} className="animate-spin" />
                                    KnowledgeStack AI is thinking...
                                </div>

                            </div>

                        )}

                        <div ref={messagesEndRef} />

                    </div>

                    {/* =================================
                        CHAT INPUT
                    ================================== */}

                    <div className="border-t border-slate-200 p-2 sm:px-6 shrink-0">

                        <ChatComposer
                            onSend={handleSendMessage}
                            disabled={!activeConversationId || loadingMessages}
                            sending={sending}
                        />

                        <p className="text-center text-[11px] text-slate-400 mt-1.5">
                            AI-generated answers may contain errors.
                            Verify important information with your sources.
                        </p>

                    </div>

                </main>

            </div>

            {/* =================================
                NEW CONVERSATION MODAL
            ================================== */}

            <NewConversationModal
                isOpen={isNewModalOpen}
                documents={documents}
                loading={loadingDocuments}
                creating={creatingConversation}
                onClose={() => setIsNewModalOpen(false)}
                onCreate={handleCreateConversation}
            />

            {/* =================================
                DELETE CONVERSATION MODAL
            ================================== */}

            <DeleteConversationModal
                isOpen={Boolean(conversationToDelete)}
                conversationTitle={conversationToDelete?.title}
                loading={deletingConversation}
                onCancel={() => setConversationToDelete(null)}
                onConfirm={confirmDeleteConversation}
            />

            {/* Edit Title Modal */}
            {editingConversation && (
                <InputModal
                    heading="Rename conversation"
                    subHeading="Enter Title"
                    initialValue={editingConversation.title}
                    submitLabel="Save"
                    loading={renaming}
                    onSubmit={handleEditTitle}
                    onCancel={() => setEditingConversation(null)}
                />
            )}

        </div>

    );
};

export default ConversationPage;