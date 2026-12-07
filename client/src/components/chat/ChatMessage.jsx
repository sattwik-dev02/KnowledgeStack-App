import ReactMarkdown from "react-markdown";

import {
    BrainCircuit,
    User,
    FileText
} from "lucide-react";


const ChatMessage = ({ message }) => {

    const isAssistant = message.role === "assistant";


    return (
        <div className={`flex gap-3 mb-6 ${isAssistant ? "justify-start" : "justify-end"
            }`}>

            {/* AI avatar */}
            {isAssistant && (
                <div className="w-9 h-9 shrink-0 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                    <BrainCircuit size={19} />
                </div>
            )}


            <div className={`max-w-[85%] ${isAssistant ? "" : "flex flex-col items-end"
                }`}>

                {/* Message content */}
                <div className={`rounded-2xl px-4 py-3 text-sm leading-7 ${isAssistant
                    ? "bg-slate-100 text-slate-800 rounded-tl-sm"
                    : "bg-emerald-500 text-white rounded-tr-sm"
                    }`}>

                    {isAssistant ? (

                        <div className="prose prose-sm max-w-none prose-p:my-2 prose-headings:font-semibold prose-code:text-emerald-700">
                            <ReactMarkdown>
                                {message.content}
                            </ReactMarkdown>
                        </div>

                    ) : (

                        <p className="whitespace-pre-wrap">
                            {message.content}
                        </p>

                    )}

                </div>


                {/* Sources */}
                {isAssistant && message.sources?.length > 0 && (

                    <div className="mt-3 w-full">

                        <p className="text-xs font-semibold text-slate-500 mb-2">
                            Sources used:
                        </p>

                        <div className="flex flex-wrap gap-2">

                            {message.sources.map((source, index) => (

                                <div
                                    key={source.chunkId || index}
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-600"
                                >

                                    <FileText
                                        size={14}
                                        className="text-emerald-500 shrink-0"
                                    />

                                    <div>
                                        <p className="font-medium">
                                            {source.fileName}
                                        </p>

                                        {source.pageStart && (
                                            <p className="text-slate-400">
                                                Page {source.pageStart}
                                                {source.pageEnd &&
                                                    source.pageEnd !== source.pageStart &&
                                                    `–${source.pageEnd}`}
                                            </p>
                                        )}
                                    </div>

                                </div>

                            ))}

                        </div>

                    </div>

                )}


                {/* Timestamp */}
                {message.createdAt && (
                    <p className="text-[11px] text-slate-400 mt-2">
                        {new Date(message.createdAt).toLocaleTimeString(
                            "en-IN",
                            {
                                hour: "2-digit",
                                minute: "2-digit"
                            }
                        )}
                    </p>
                )}

            </div>


            {/* User avatar */}
            {!isAssistant && (
                <div className="w-9 h-9 shrink-0 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center">
                    <User size={18} />
                </div>
            )}

        </div>
    );
};

export default ChatMessage;