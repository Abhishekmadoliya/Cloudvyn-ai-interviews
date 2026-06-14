import { Mic, MicOff, PhoneOff, Play, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AIStatus } from "@/hooks/useInterviewSocket";

interface InterviewControlsProps {
    interviewActive: boolean;
    isMuted: boolean;
    aiStatus: AIStatus;
    onStart: () => void;
    onFinish: () => void;
    onToggleMute: () => void;
}

export function InterviewControls({
    interviewActive,
    isMuted,
    aiStatus,
    onStart,
    onFinish,
    onToggleMute,
}: InterviewControlsProps) {
    const isConnecting = aiStatus === "connecting";

    if (!interviewActive) {
        return (
            <footer className="w-full max-w-5xl flex items-center justify-center gap-4 pt-4 mt-2 shrink-0">
                <Button
                    onClick={onStart}
                    disabled={isConnecting}
                    size="lg"
                    className="px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full shadow-md transition-all flex items-center gap-2 h-14 text-base disabled:opacity-60"
                >
                    {isConnecting ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Connecting...
                        </>
                    ) : (
                        <>
                            <Play className="w-5 h-5 fill-current" />
                            Start Interview
                        </>
                    )}
                </Button>
            </footer>
        );
    }

    return (
        <footer className="w-full max-w-5xl flex items-center justify-center gap-4 pt-4 mt-2 shrink-0">
            <div className="flex items-center gap-4">
                {/* Mute toggle */}
                <Button
                    onClick={onToggleMute}
                    variant={isMuted ? "destructive" : "outline"}
                    size="icon"
                    className={`h-14 w-14 rounded-full shadow-sm border-2 transition-all ${
                        isMuted
                            ? "bg-rose-100 text-rose-600 border-rose-200 hover:bg-rose-200 hover:text-rose-700"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                    title={isMuted ? "Unmute Mic" : "Mute Mic"}
                >
                    {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </Button>

                {/* End interview */}
                <Button
                    onClick={onFinish}
                    variant="destructive"
                    size="lg"
                    className="px-8 font-semibold rounded-full shadow-md transition-all flex items-center gap-2 h-14 text-base"
                >
                    <PhoneOff className="w-5 h-5" />
                    End Interview
                </Button>
            </div>
        </footer>
    );
}
