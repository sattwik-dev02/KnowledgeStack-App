import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Sparkles, BookOpen, Lightbulb } from "lucide-react";
import aiService from "../../services/aiService";
import toast from "react-hot-toast";
import SummaryContent from "./SummaryContent";
import ConceptExplanationContent from "./ConceptExplanationContent";

const AIActions = () => {

    const { id: documentId } = useParams();
    const [loadingAction, setLoadingAction] = useState(null);
    const [summary, setSummary] = useState(null);
    const [isSummaryLoading, setIsSummaryLoading] = useState(true);
    const [conceptData, setConceptData] = useState(null);
    const [concept, setConcept] = useState("");

    // Load previously saved summary when document opens
    useEffect(() => {
        let ignore = false;

        const fetchSavedSummary = async () => {
            if (!documentId) {
                setSummary(null);
                setIsSummaryLoading(false);
                return;
            }

            try {
                setIsSummaryLoading(true);

                // Clear previous document's summary
                setSummary(null);

                // Fetch saved content from backend
                const result = await aiService.getDocumentSummary(documentId);
                console.log("Saved AI content:", result);

                // Update summary state
                if (!ignore) {
                    setSummary(result?.summary || null);
                }
            } catch (error) {
                console.error("Fetch saved summary error:", error);

                if (!ignore) {
                    toast.error(error.message || "Unable to load saved document summary.");
                }
            } finally {
                if (!ignore) {
                    setIsSummaryLoading(false);
                }
            }
        };

        fetchSavedSummary();

        return () => {
            ignore = true;
        };
    }, [documentId]);

    const handleGenerateSummary = async () => {
        try {
            setLoadingAction("summary");

            const result = await aiService.generateSummary(documentId);
            console.log("Generated summary:", result);

            const generatedSummary = result?.summary;

            if (!generatedSummary || typeof generatedSummary.overview !== "string") {
                throw new Error("Summary data not found.");
            }

            // Update UI with newly generated and saved summary
            setSummary(generatedSummary);
            toast.success("Summary generated successfully!");
        } catch (error) {
            console.error("Summary generation error:", error);
            toast.error(error.message || "Unable to generate document summary.");
        } finally {
            setLoadingAction(null);
        }
    };

    const handleExplainConcept = async (e) => {
        e.preventDefault();

        if (!concept?.trim()) {
            toast.error("Please enter a concept to explain.");
            return;
        }
        try {
            setLoadingAction("explain");
            const result = await aiService.explainConcept(
                concept.trim(),
                [documentId]
            );
            console.log("Concept explanation:", result);

            // Update the explanation only after successful generation
            setConceptData(result);
            toast.success("Concept explained successfully!");
        } catch (error) {
            console.error("Explain concept error:", error);
            toast.error(error.response?.data?.message || "Unable to explain this concept.");
        } finally {
            setLoadingAction(null);
        }
    };

    return (
        <>
            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/60 rounded-2xl shadow-xl shadow-slate-200/50 overflow-hidden">
                {/* Header */}
                <div className="px-6 py-5 border-b border-slate-200/60 bg-linear-to-br from-slate-50/50 to-white/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-purple-500/25 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-white" strokeWidth={2} />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900">
                                AI Assistant
                            </h3>
                            <p className="text-xs text-slate-500">Powered by advanced AI</p>
                        </div>
                    </div>
                </div>

                <div className="p-6 space-y-6">
                    {/* Generate Summary */}
                    <div className="group p-5 bg-linear-to-br from-slate-50/50 to-white rounded-xl border border-slate-200/60 hover:border-slate-300/60 hover:shadow-md transition-all duration-200">
                        <div className="flex items-start justify-between flex-wrap gap-4">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-8 h-8 rounded-lg bg-linear-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
                                        <BookOpen
                                            className="w-4 h-4 text-blue-600"
                                            strokeWidth={2}
                                        />
                                    </div>
                                    <h4 className="font-semibold text-slate-900">
                                        Generate Summary
                                    </h4>
                                </div>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    Get a concise summary of the entire document.
                                </p>
                            </div>

                            <button
                                onClick={handleGenerateSummary}
                                disabled={loadingAction === "summary" || isSummaryLoading}
                                className="shrink-0 h-10 px-5 bg-linear-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-600 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 cursor-pointer"
                            >
                                {isSummaryLoading ? (
                                    <span>Loading saved summary...</span>
                                ) : loadingAction === "summary" ? (
                                    <span className="flex items-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Loading...
                                    </span>
                                ) : (
                                    summary ? "Regenerate Summary" : "Summarize"
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Generated Summary */}
                    {summary && (
                        <SummaryContent summary={summary} />
                    )}

                    {/* Explain Concept */}
                    <div className="group p-5 bg-linear-to-br from-slate-50/50 to-white rounded-xl border border-slate-200/60 hover:border-slate-300/60 hover:shadow-md transition-all duration-200">
                        <form onSubmit={handleExplainConcept}>
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
                                    <Lightbulb
                                        className="w-4 h-4 text-amber-600"
                                        strokeWidth={2}
                                    />
                                </div>
                                <h4 className="font-semibold text-slate-900">
                                    Explain a Concept
                                </h4>
                            </div>
                            <p className="text-sm text-slate-600 leading-relaxed mb-4">
                                Enter a topic or concept from the document to get a detailed explanation.
                            </p>

                            <div className="flex items-center flex-wrap gap-3">
                                <input
                                    type="text"
                                    value={concept}
                                    onChange={(e) => setConcept(e.target.value)}
                                    placeholder="e.g., 'React Hooks'"
                                    className="flex-1 h-11 px-4 border-2 border-slate-200 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all duration-200 focus:outline-none focus:border-emerald-500 focus:bg-white focus:shadow-lg focus:shadow-purple-500/10"
                                    disabled={loadingAction === "explain"}
                                />
                                <button
                                    type="submit"
                                    disabled={loadingAction === "explain" || !concept.trim()}
                                    className="shrink-0 h-11 px-5 bg-linear-to-r from-emerald-600 to-emerald-500 hover:from-emerald-600 hover:to-emerald-600 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 cursor-pointer"
                                >
                                    {loadingAction === "explain" ? (
                                        <span className="flex items-center gap-2">
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Loading...
                                        </span>
                                    ) : (
                                        "Explain"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            {/* Generated Concept Explanation */}
            {conceptData && (
                <ConceptExplanationContent data={conceptData} />
            )}

        </>
    )
}

export default AIActions;