import { useState } from "react";

import {
    Send,
    LoaderCircle
} from "lucide-react";


const ChatComposer = ({ onSend, disabled, sending }) => {
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        const question = message.trim();

        if (!question || disabled || sending) {
            return;
        }

        const success = await onSend(question);

        // Clear only when message was successfully sent
        if (success) {
            setMessage("");
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="border border-slate-200 rounded-2xl bg-white shadow-sm p-4 focus-within:border-emerald-400 transition"
        >




            <div className="flex items-center justify-between mt-2">

                {/* <span className="text-xs text-slate-400">
                    Enter to send · Shift + Enter for new line
                </span> */}
                <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask anything about this document..."
                    disabled={disabled || sending}
                    rows={2}
                    maxLength={6000}
                    className="w-full resize-none outline-none text-sm text-slate-700 placeholder:text-slate-400 disabled:opacity-50"
                />

                <button
                    type="submit"
                    disabled={!message.trim() || disabled || sending}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white transition"
                >

                    {sending ? (
                        <LoaderCircle
                            size={16}
                            className="animate-spin"
                        />
                    ) : (
                        <Send size={16} />
                    )}

                    <span className="text-sm">
                        {sending ? "Thinking..." : "Send"}
                    </span>

                </button>

            </div>

        </form>
    );
};

export default ChatComposer;