import { Sparkles, BookOpen, Lightbulb, GraduationCap, Brain, Hash } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";

const SummaryContent = ({ summary }) => {

    if (!summary) return null;

    return (
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">

            {/* Header */}
            <header className="flex items-center gap-3 px-5 py-5 sm:px-6 border-b border-slate-100 bg-emerald-50/30">

                <div className="flex items-center justify-center w-11 h-11 shrink-0 rounded-xl bg-emerald-50 text-emerald-600">
                    <Sparkles size={22} />
                </div>

                <div className="min-w-0">
                    <p className="text-xs font-semibold text-emerald-600 mb-1">AI GENERATED SUMMARY</p>
                    <h2 className="text-lg sm:text-xl font-semibold text-slate-800">{summary.title || "Document Summary"}</h2>
                </div>

            </header>

            {/* Summary Content */}
            <div className="px-5 py-5 sm:px-6 sm:py-6">

                <div className="space-y-7">

                    {/* Overview */}
                    <section>

                        <div className="flex items-center gap-2 mb-3">
                            <BookOpen size={18} className="text-emerald-600" />
                            <h3 className="text-base font-semibold text-slate-800">Overview</h3>
                        </div>

                        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 sm:p-5">
                            <p className="text-sm sm:text-[15px] text-slate-600 leading-7 whitespace-pre-wrap">
                                {summary.overview}
                            </p>
                        </div>

                    </section>

                    {/* Key Points */}
                    {summary.keyPoints?.length > 0 && (
                        <section>

                            <div className="flex items-center gap-2 mb-4">
                                <Hash size={18} className="text-emerald-600" />
                                <h3 className="text-base font-semibold text-slate-800">Key Points</h3>
                                <span className="text-xs text-slate-400 ml-auto">{summary.keyPoints.length} points</span>
                            </div>

                            <div className="space-y-3">

                                {summary.keyPoints.map((point, index) => (
                                    <div
                                        key={index}
                                        className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3 sm:p-4 hover:border-emerald-200 transition"
                                    >

                                        <span className="flex items-center justify-center w-7 h-7 shrink-0 rounded-lg bg-emerald-50 text-emerald-600 text-xs font-semibold">
                                            {String(index + 1).padStart(2, "0")}
                                        </span>

                                        <div className="text-sm text-slate-600 leading-6 pt-0.5">
                                            <ReactMarkdown remarkPlugins={[remarkBreaks]}>
                                                {point}
                                            </ReactMarkdown>
                                        </div>

                                    </div>
                                ))}

                            </div>

                        </section>
                    )}

                    {/* Important Terms */}
                    {summary.importantTerms?.length > 0 && (
                        <section>

                            <div className="flex items-center gap-2 mb-4">
                                <Brain size={18} className="text-violet-600" />
                                <h3 className="text-base font-semibold text-slate-800">Important Terms</h3>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                {summary.importantTerms.map((item, index) => (
                                    <div
                                        key={index}
                                        className="rounded-xl border border-violet-100 bg-violet-50/40 p-4"
                                    >
                                        <h4 className="text-sm font-semibold text-violet-700 mb-2">{item.term}</h4>
                                        <p className="text-sm text-slate-600 leading-6">{item.definition}</p>
                                    </div>
                                ))}

                            </div>

                        </section>
                    )}

                    {/* Key Takeaways */}
                    {summary.takeaways?.length > 0 && (
                        <section>

                            <div className="flex items-center gap-2 mb-4">
                                <Lightbulb size={18} className="text-amber-500" />
                                <h3 className="text-base font-semibold text-slate-800">Key Takeaways</h3>
                            </div>

                            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 sm:p-5">

                                <ul className="space-y-3">

                                    {summary.takeaways.map((takeaway, index) => (
                                        <li key={index} className="flex items-start gap-3">
                                            <GraduationCap size={18} className="text-amber-600 shrink-0 mt-1" />
                                            <p className="text-sm text-slate-700 leading-6">{takeaway}</p>
                                        </li>
                                    ))}

                                </ul>

                            </div>

                        </section>
                    )}

                </div>

            </div>

        </section>
    );
};

export default SummaryContent;