import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import toast from "react-hot-toast";

import conversationService from "../../services/conversationService.js";

import ConversationList from "./ConversationList";
import ChatMessage from "./ChatMessage";
import ChatComposer from "./ChatComposer";

import {
    BrainCircuit,
    Sparkles,
    FileText,
    LoaderCircle,
    MessageSquare,
    Menu
} from "lucide-react";
import InputModal from "../common/InputModal.jsx";
import DeleteConversationModal from "./DeleteConversationModal.jsx";


const DocumentChatTab = ({
    documentId,
    documentName
}) => {

    // Conversation states
    const [conversations, setConversations] = useState([]);

    const [activeConversationId, setActiveConversationId] =
        useState(null);

    // Message states
    const [messages, setMessages] = useState([]);

    // Loading states
    const [loadingConversations, setLoadingConversations] =
        useState(true);

    const [loadingMessages, setLoadingMessages] =
        useState(false);

    const [creatingConversation, setCreatingConversation] =
        useState(false);

    const [sending, setSending] = useState(false);
    const [isConversationListOpen, setIsConversationListOpen] = useState(false);

    const [inpModal, setInpModal] = useState(false);
    const [editingConversation, setEditingConversation] = useState(null);
    const [renaming, setRenaming] = useState(false);

    const messagesEndRef = useRef(null);


    // ====================================
    // 1. Load conversations for this document
    // ====================================

    const loadConversations = useCallback(async () => {
        try {
            setLoadingConversations(true);

            const result = await conversationService.getAllConversations({
                documentId
            });

            const conversationList = result.conversations || [];

            setConversations(conversationList);

            // Preserve current selection if it still exists.
            // Otherwise, open the most recent conversation.
            setActiveConversationId(currentId => {
                const stillExists = conversationList.some(
                    item => item._id === currentId
                );

                if (stillExists) {
                    return currentId;
                }

                return conversationList[0]?._id || null;
            });

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to load conversations."
            );

        } finally {
            setLoadingConversations(false);
        }
    }, [documentId]);


    useEffect(() => {
        loadConversations();
    }, [loadConversations]);


    // ====================================
    // 2. Create new conversation
    // ====================================

    const handleNewConversation = async (newTitle) => {
        try {
            setCreatingConversation(true);
            const title = (typeof newTitle === "string" && newTitle.trim()) ? newTitle : "New Conversation";

            const result = await conversationService.createConversation({
                title: title,

                documentIds: [documentId]
            });

            const newConversation = result.conversation;

            setConversations(previous => [
                newConversation,
                ...previous.filter(
                    item => item._id !== newConversation._id
                )
            ]);

            setMessages([]);

            setActiveConversationId(newConversation._id);
            setIsConversationListOpen(false);

            toast.success("New conversation started.");

        } catch (error) {
            console.log(error.message);
            toast.error(
                error.response?.data?.message ||
                "Unable to create conversation."
            );

        } finally {
            setCreatingConversation(false);
        }
    };


    // ====================================
    // 3. Load selected conversation messages
    // ====================================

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

                const result = await conversationService.getConversationMessages(
                    activeConversationId
                );

                if (!cancelled) {
                    setMessages(result.messages || []);
                }

            } catch (error) {
                if (!cancelled) {
                    toast.error(
                        error.response?.data?.message ||
                        "Unable to load chat history."
                    );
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


    // ====================================
    // 4. Select conversation
    // ====================================

    const handleSelectConversation = (conversationId) => {
        if (conversationId === activeConversationId) {
            setIsConversationListOpen(false);
            return;
        }

        setActiveConversationId(conversationId);

        // Close drawer after selecting a conversation
        setIsConversationListOpen(false);
    };


    // ====================================
    // 5. Delete conversation
    // ====================================

    const handleDeleteConversation = async (conversationId) => {

        const confirmed = window.confirm(
            "Delete this conversation and all its messages?"
        );

        if (!confirmed) return;

        try {
            await conversationService.deleteConversation(conversationId);

            const remainingConversations = conversations.filter(
                item => item._id !== conversationId
            );

            setConversations(remainingConversations);

            if (activeConversationId === conversationId) {

                // Open another conversation, if available.
                setActiveConversationId(
                    remainingConversations[0]?._id || null
                );

                setMessages([]);
            }

            toast.success("Conversation deleted.");

        } catch (error) {
            toast.error(
                error.message ||
                "Unable to delete conversation."
            );
        }
    };


    // ====================================
    // 6. Send message to document AI
    // ====================================

    const handleSendMessage = async (question) => {

        if (!activeConversationId) {
            toast.error("Please start a conversation first.");
            return false;
        }

        try {
            setSending(true);

            const result = await conversationService.sendMessage(
                activeConversationId,
                question
            );

            // Append the persisted user and AI messages.
            setMessages(previous => [
                ...previous,
                result.userMessage,
                result.assistantMessage
            ]);

            // Refresh conversation activity.
            await loadConversations();

            return true;

        } catch (error) {

            toast.error(
                error.message ||
                "Unable to generate AI response."
            );

            // The backend may have saved the user message
            // before Gemini generation failed.
            try {
                const history = await conversationService.getConversation(
                    activeConversationId
                );

                setMessages(history.messages || []);

            } catch {
                // Keep the original error notification.
            }

            return false;

        } finally {
            setSending(false);
        }
    };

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

            const result = await conversationService.renameConversation(
                conversationId,
                trimmed
            );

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


    // ====================================
    // 7. Auto-scroll messages
    // ====================================

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end"
        });
    }, [messages, sending]);


    // Active conversation
    const activeConversation = conversations.find(
        item => item._id === activeConversationId
    );


    return (

        <div className="
        relative
        flex w-full
        h-[min(720px,calc(100dvh-340px))]
        min-h-[480px]
        bg-white
        border border-slate-200
        rounded-xl
        overflow-hidden
        shadow-sm
        ">


            {/* =================================
          LEFT: CONVERSATION SIDEBAR
      ================================== */}

            <ConversationList
                conversations={conversations}

                activeConversationId={activeConversationId}

                onSelect={handleSelectConversation}

                onNewConversation={setInpModal}

                onTitleEdit={setEditingConversation}

                onDelete={handleDeleteConversation}

                loading={loadingConversations}

                creating={creatingConversation}
                isOpen={isConversationListOpen}
                onClose={() => setIsConversationListOpen(false)}
            />
            {/* Mobile sidebar backdrop */}
            {isConversationListOpen && (
                <button
                    type="button"
                    aria-label="Close conversations menu"
                    onClick={() => setIsConversationListOpen(false)}
                    className="
                    absolute inset-0
                    z-20
                    bg-slate-900/30
                    backdrop-blur-[1px]
                    md:hidden"
                />
            )}

            {/* =================================
          RIGHT: CHAT AREA
      ================================== */}

            <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">


                {/* Chat Header */}

                {/* Chat Header */}
                <header className="
                flex items-center justify-between
                gap-3
                px-4 sm:px-5 py-2
                border-b border-slate-100
                bg-white
                ">

                    {/* Left section */}
                    <div className="flex items-center gap-3 min-w-0">

                        {/* Hamburger - mobile only */}
                        <button
                            type="button"
                            onClick={() => {
                                setIsConversationListOpen(previous => !previous);
                            }}
                            aria-label={isConversationListOpen ? "Close conversations" : "Open conversations"}
                            aria-expanded={isConversationListOpen}
                            aria-controls="document-conversation-list"
                            className="
                                md:hidden
                                flex items-center justify-center
                                w-9 h-9 shrink-0
                                rounded-lg
                                border border-slate-200
                                text-slate-600
                                hover:bg-slate-50
                                hover:text-emerald-600
                                transition"
                        >
                            <Menu size={20} />
                        </button>

                        {/* Conversation information */}
                        <div className="min-w-0">

                            <h3 className="font-semibold text-slate-800 truncate">
                                {activeConversation?.title || "Document Assistant"}
                            </h3>

                            <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-400">

                                <FileText size={13} className="shrink-0" />

                                <span className="truncate">
                                    {documentName}
                                </span>

                            </div>

                        </div>

                    </div>


                    {/* Right section */}
                    <div className="
                    flex items-center gap-2
                    shrink-0
                    text-emerald-600">

                        <BrainCircuit size={20} />

                        <span className="text-xs font-medium hidden sm:inline">
                            KnowledgeStack AI
                        </span>

                    </div>

                </header>



                {/* Message Area */}
                <div className="
                        flex-1 min-h-0
                        overflow-y-auto
                        px-4 sm:px-7
                        py-6
                ">


                    {/* No conversation selected */}
                    {!activeConversationId && !loadingConversations && (

                        <div className="h-full flex flex-col items-center justify-center text-center px-5">

                            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">

                                <Sparkles
                                    size={30}
                                    className="text-emerald-500"
                                />

                            </div>

                            <h3 className="text-lg font-semibold text-slate-800">
                                Your Document AI Assistant
                            </h3>

                            <p className="text-sm text-slate-500 mt-2 max-w-md">
                                Start a conversation and ask anything about
                                {` ${documentName}`}.
                                Get contextual answers based on your uploaded material.
                            </p>

                            <button
                                onClick={() => handleNewConversation()}
                                disabled={creatingConversation}
                                className="
                                    mt-5  
                                    flex items-center gap-2
                                    bg-emerald-500 hover:bg-emerald-600
                                    text-white
                                    px-5 py-2.5
                                    rounded-lg
                                    text-sm font-medium
                                    transition
                                    disabled:opacity-50
                                    "
                            >

                                <MessageSquare size={17} />

                                Start New Conversation

                            </button>

                        </div>

                    )}


                    {/* Loading messages */}
                    {activeConversationId && loadingMessages && (

                        <div className="flex justify-center items-center h-full">

                            <LoaderCircle
                                size={25}
                                className="animate-spin text-emerald-500"
                            />

                        </div>

                    )}


                    {/* Empty conversation */}
                    {activeConversationId &&
                        !loadingMessages &&
                        messages.length === 0 && (

                            <div className="h-full flex flex-col items-center justify-center text-center">

                                <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">

                                    <BrainCircuit
                                        size={27}
                                        className="text-emerald-500"
                                    />

                                </div>

                                <h3 className="font-semibold text-slate-800">
                                    What would you like to learn?
                                </h3>

                                <p className="text-sm text-slate-400 mt-2 max-w-sm">
                                    Ask questions, understand difficult concepts
                                    and explore information from this document.
                                </p>

                            </div>

                        )}


                    {/* Display messages */}
                    {!loadingMessages && messages.map(message => (

                        <ChatMessage
                            key={message._id}
                            message={message}
                        />

                    ))}


                    {/* AI loading indicator */}
                    {sending && (

                        <div className="flex items-center gap-3 mb-5">

                            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center">

                                <BrainCircuit size={19} />

                            </div>

                            <div className="flex items-center gap-2 text-sm text-emerald-600">

                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />

                                AI is thinking...

                            </div>

                        </div>

                    )}


                    <div ref={messagesEndRef} />

                </div>


                {/* Input Area */}
                <div className="border-t border-slate-100 p-2 sm:px-6">

                    <ChatComposer
                        onSend={handleSendMessage}
                        disabled={!activeConversationId || loadingMessages}
                        sending={sending}
                    />

                    <p className="text-center text-[11px] text-slate-400 mt-1">

                        AI-generated answers may contain errors.
                        Verify important information with your sources.

                    </p>

                </div>

            </main>
            {inpModal && <InputModal heading="Create New Conversation" subHeading="Enter Conversation Title" submitLabel="Create" onSubmit={handleNewConversation} onCancel={setInpModal} />}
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

export default DocumentChatTab;