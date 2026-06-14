import { Bot, Mic, Volume2, Wifi, Loader2 } from "lucide-react";
import type { AIStatus } from "@/hooks/useInterviewSocket";

interface AIStatusOrbProps {
    status: AIStatus;
}

const STATUS_CONFIG: Record<AIStatus, {
    outerClass: string;
    innerClass: string;
    icon: typeof Bot;
    iconClass: string;
    label: string;
    labelClass: string;
}> = {
    idle: {
        outerClass: "bg-slate-100 scale-90",
        innerClass: "border-slate-200 text-slate-400",
        icon: Bot,
        iconClass: "w-10 h-10",
        label: "Ready",
        labelClass: "text-slate-500",
    },
    connecting: {
        outerClass: "bg-indigo-100 scale-100 animate-pulse",
        innerClass: "border-indigo-300 text-indigo-500 shadow-md shadow-indigo-200/50",
        icon: Loader2,
        iconClass: "w-10 h-10 animate-spin",
        label: "Connecting...",
        labelClass: "text-indigo-600",
    },
    listening: {
        outerClass: "bg-indigo-100 scale-100",
        innerClass: "border-indigo-400 text-indigo-600 shadow-md shadow-indigo-200/50",
        icon: Mic,
        iconClass: "w-10 h-10",
        label: "Listening...",
        labelClass: "text-indigo-600",
    },
    speaking: {
        outerClass: "bg-emerald-100 scale-110 animate-pulse",
        innerClass: "border-emerald-400 text-emerald-600 shadow-lg shadow-emerald-200/50",
        icon: Volume2,
        iconClass: "w-10 h-10 animate-bounce",
        label: "Speaking...",
        labelClass: "text-emerald-600",
    },
    thinking: {
        outerClass: "bg-amber-100 scale-105 animate-pulse",
        innerClass: "border-amber-400 text-amber-600 shadow-md shadow-amber-200/50",
        icon: Wifi,
        iconClass: "w-10 h-10 animate-pulse",
        label: "Thinking...",
        labelClass: "text-amber-600",
    },
};

export function AIStatusOrb({ status }: AIStatusOrbProps) {
    const cfg = STATUS_CONFIG[status];
    const Icon = cfg.icon;

    return (
        <div className="flex flex-col items-center justify-center gap-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Interviewer Status
            </span>

            <div className="relative flex items-center justify-center w-32 h-32">
                {/* Glow ring */}
                <div
                    className={`absolute inset-0 rounded-full transition-all duration-700 ${cfg.outerClass}`}
                />

                {/* Inner circle */}
                <div
                    className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center border-4 transition-all duration-500 bg-white ${cfg.innerClass}`}
                >
                    <Icon className={cfg.iconClass} />
                </div>
            </div>

            <span
                className={`text-base font-bold uppercase tracking-wider transition-all duration-300 ${cfg.labelClass}`}
            >
                {cfg.label}
            </span>
        </div>
    );
}
