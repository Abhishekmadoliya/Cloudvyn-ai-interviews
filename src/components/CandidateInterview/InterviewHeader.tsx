import { Bot } from "lucide-react";
import type { AIStatus } from "@/hooks/useInterviewSocket";

interface InterviewHeaderProps {
    connected: boolean;
    interviewTitle: string;
    candidateName: string;
    elapsedSeconds: number;
    aiStatus: AIStatus;
}

function formatTime(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InterviewHeader({
    connected,
    interviewTitle,
    candidateName,
    elapsedSeconds,
    aiStatus,
}: InterviewHeaderProps) {
    return (
        <header className="w-full max-w-5xl flex items-center justify-between pb-4 mb-4 border-b border-slate-200 shrink-0">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center font-bold text-lg text-indigo-700 shadow-sm border border-indigo-200">
                    <Bot className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="font-bold text-xl tracking-tight text-slate-900">
                        {interviewTitle || "Technical Interview"}
                    </h1>
                    <p className="text-xs text-slate-500">
                        Candidate: {candidateName}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-3">
                {/* Elapsed timer */}
                {aiStatus !== "idle" && (
                    <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
                        {formatTime(elapsedSeconds)}
                    </span>
                )}

                {/* Connection indicator */}
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                    <span className="flex h-2.5 w-2.5 relative">
                        <span
                            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                                connected ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                        />
                        <span
                            className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                                connected ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                        />
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                        {connected ? "Connected" : "Disconnected"}
                    </span>
                </div>
            </div>
        </header>
    );
}
