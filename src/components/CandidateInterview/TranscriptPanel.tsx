import { useEffect, useRef } from "react";
import { Bot, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TranscriptMessage } from "@/hooks/useInterviewSocket";

interface TranscriptPanelProps {
    messages: TranscriptMessage[];
    candidateName: string;
}

export function TranscriptPanel({ messages, candidateName }: TranscriptPanelProps) {
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <Card className="flex-[2] flex flex-col shadow-sm border-slate-200 overflow-hidden">
            <CardHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
                <CardTitle className="text-base font-bold text-slate-800 m-0">
                    Live Transcript
                </CardTitle>
                <span className="text-xs font-medium text-slate-500 bg-slate-200/50 px-2.5 py-1 rounded-full">
                    {messages.length} exchanges
                </span>
            </CardHeader>

            <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
                <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-5 w-full">
                    {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center p-8">
                            <Bot className="w-16 h-16 text-slate-200 mb-4" />
                            <p className="text-base font-medium text-slate-500">
                                The interview will begin once you click "Start Interview".
                            </p>
                            <p className="text-sm text-slate-400 mt-2">
                                Your conversation transcript will appear here in real time.
                            </p>
                        </div>
                    ) : (
                        messages.map((msg, index) => {
                            const isInterviewer = msg.role === "interviewer";
                            return (
                                <div
                                    key={index}
                                    className={`flex gap-3 max-w-[85%] ${
                                        isInterviewer ? "self-start" : "self-end flex-row-reverse"
                                    }`}
                                >
                                    {/* Avatar */}
                                    <div
                                        className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center shadow-sm border ${
                                            isInterviewer
                                                ? "bg-white border-slate-200 text-indigo-600"
                                                : "bg-indigo-600 border-indigo-700 text-white"
                                        }`}
                                    >
                                        {isInterviewer ? (
                                            <Bot className="w-4 h-4" />
                                        ) : (
                                            <User className="w-4 h-4" />
                                        )}
                                    </div>

                                    {/* Bubble */}
                                    <div
                                        className={`px-4 py-3 text-sm leading-relaxed text-left shadow-sm border ${
                                            isInterviewer
                                                ? "bg-white text-slate-800 rounded-2xl rounded-tl-none border-slate-200"
                                                : "bg-indigo-50 text-indigo-900 rounded-2xl rounded-tr-none border-indigo-100"
                                        }`}
                                    >
                                        <p className="font-bold text-xs opacity-70 mb-1">
                                            {isInterviewer ? "Interviewer" : candidateName}
                                        </p>
                                        <p className="whitespace-pre-wrap">
                                            {msg.text || (
                                                <span className="inline-flex gap-1">
                                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={endRef} />
                </div>
            </CardContent>
        </Card>
    );
}
