import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";

import { Sparkles, BookOpen, FileText, Quote, Layers } from "lucide-react";

const ConceptExplanationContent = ({ data }) => {

    if (!data) return null;

    const explanation = data.explanation || "";
    const sources = Array.isArray(data.sources) ? data.sources : [];
    const concept = data.concept || "Concept Explanation";

    return (
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">

            {/* Header */}
            <header className="flex items-start gap-3 px-5 py-5 sm:px-6 border-b border-slate-100 bg-violet-50/30">

                <div className="flex items-center justify-center w-11 h-11 shrink-0 rounded-xl bg-violet-50 text-violet-600">
                    <Sparkles size={22} />
                </div>

                <div className="min-w-0">
                    <p className="text-xs font-medium text-violet-600 mb-1">AI CONCEPT EXPLANATION</p>
                    <h2 className="text-lg sm:text-xl font-semibold text-slate-800 break-words">{concept}</h2>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">Explained using your uploaded material</p>
                </div>

            </header>

            {/* Explanation and Sources */}
            <div className="px-5 py-5 sm:px-6 sm:py-6">

                {/* Explanation */}
                <section>

                    <div className="flex items-center gap-2 mb-5">
                        <BookOpen size={19} className="text-violet-600" />
                        <h3 className="text-base font-semibold text-slate-800">Explanation</h3>
                    </div>

                    <article className="concept-markdown text-slate-700 text-sm sm:text-[15px] leading-7">
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeKatex, rehypeHighlight]}
                        >
                            {explanation}
                        </ReactMarkdown>
                    </article>

                </section>

                {/* Source References */}
                {sources.length > 0 && (
                    <section className="mt-10 pt-6 border-t border-slate-200">

                        <div className="flex items-center gap-2 mb-5">
                            <Layers size={19} className="text-emerald-600" />
                            <h3 className="text-base font-semibold text-slate-800">Source References</h3>
                            <span className="ml-auto text-xs text-slate-400">{sources.length} sources</span>
                        </div>

                        <div className="space-y-4">

                            {sources.map((source, index) => {

                                const score = typeof source.score === "number" ? `${(source.score * 100).toFixed(1)}%` : null;

                                return (
                                    <div
                                        key={source.chunkId || `${source.documentId}-${index}`}
                                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                                    >

                                        {/* Source Header */}
                                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">

                                            <div className="flex items-start gap-3 min-w-0">

                                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                                                    <FileText size={19} />
                                                </div>

                                                <div className="min-w-0">
                                                    <h4 className="text-sm font-medium text-slate-800 break-words">
                                                        {source.fileName || "Source document"}
                                                    </h4>
                                                    <p className="text-xs text-slate-400 mt-1">
                                                        {source.pageStart != null
                                                            ? source.pageStart === source.pageEnd
                                                                ? `Page ${source.pageStart}`
                                                                : `Pages ${source.pageStart}–${source.pageEnd}`
                                                            : "Page not specified"}
                                                    </p>
                                                </div>

                                            </div>

                                            {/* Relevance Score */}
                                            {score && (
                                                <div className="shrink-0 self-start rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 text-xs font-medium">
                                                    Match {score}
                                                </div>
                                            )}

                                        </div>

                                        {/* Source Snippet */}
                                        {source.snippet && (
                                            <div className="mt-4 border-l-2 border-emerald-300 pl-3">

                                                <div className="flex items-center gap-2 mb-2 text-xs text-slate-400">
                                                    <Quote size={14} />
                                                    <span>Source excerpt</span>
                                                </div>

                                                <p className="text-sm text-slate-600 leading-6 whitespace-pre-wrap">
                                                    {source.snippet}
                                                </p>

                                            </div>
                                        )}

                                    </div>
                                );
                            })}

                        </div>

                    </section>
                )}

            </div>

        </section>
    );
};

export default ConceptExplanationContent;