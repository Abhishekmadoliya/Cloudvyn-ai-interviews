import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import axios from "axios";
import { BACKEND_URL } from "@/config/interviewConfig";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useInterviewSocket } from "@/hooks/useInterviewSocket";
import { InterviewHeader } from "@/components/CandidateInterview/InterviewHeader";
import { AIStatusOrb } from "@/components/CandidateInterview/AIStatusOrb";
import { TranscriptPanel } from "@/components/CandidateInterview/TranscriptPanel";
import { InterviewControls } from "@/components/CandidateInterview/InterviewControls";

type SessionValidation =
    | { status: "loading" }
    | { status: "valid"; candidateId: string; interviewId: string; candidateName: string; interviewTitle: string; interviewDesc: string }
    | { status: "error"; errorType: string };

/**
 * CandidateInterviewPage — the real candidate-facing interview page.
 * Validates the session, connects via WebSocket, and provides a full
 * voice interview experience with AI.
 */
export function CandidateInterviewPage() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const [session, setSession] = useState<SessionValidation>({ status: "loading" });

    // Validate session on mount
    useEffect(() => {
        if (!sessionId) {
            navigate("/session/not-found");
            return;
        }

        (async () => {
            try {
                const { data, status } = await axios.post(`${BACKEND_URL}/api/v1/check-session`, {
                    sessionId,
                });

                if (status === 200 && data.success) {
                    const { sessionStatus, candidate, interview } = data.data;

                    if (sessionStatus === "active") {
                        setSession({
                            status: "valid",
                            candidateId: candidate.id,
                            interviewId: interview.id,
                            candidateName: candidate.name || "Candidate",
                            interviewTitle: interview.title || "Technical Interview",
                            interviewDesc: interview.description || "",
                        });
                    } else {
                        toast.error(
                            sessionStatus === "expired"
                                ? "This interview session has expired."
                                : "This interview session is not active."
                        );
                        navigate(`/session/${sessionStatus}`);
                    }
                } else {
                    navigate("/session/not-found");
                }
            } catch (error) {
                console.error("Session validation failed:", error);
                navigate("/session/not-found");
            }
        })();
    }, [sessionId, navigate]);

    // ── Loading state ───────────────────────────────────────────────
    if (session.status === "loading") {
        return (
            <div className="h-screen w-full bg-slate-50 flex items-center justify-center font-sans">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
                    <p className="text-sm font-medium text-slate-500">
                        Validating your session...
                    </p>
                </div>
            </div>
        );
    }

    // ── Error state (should redirect, but fallback) ─────────────────
    if (session.status === "error") {
        return null;
    }

    // ── Valid session → render interview ─────────────────────────────
    return (
        <ValidatedInterview
            candidateId={session.candidateId}
            interviewId={session.interviewId}
            candidateName={session.candidateName}
            interviewTitle={session.interviewTitle}
            interviewDesc={session.interviewDesc}
        />
    );
}

// ─────────────────────────────────────────────────────────────────────
// The actual interview UI — only rendered after session validation passes
// ─────────────────────────────────────────────────────────────────────

interface ValidatedInterviewProps {
    candidateId: string;
    interviewId: string;
    candidateName: string;
    interviewTitle: string;
    interviewDesc: string;
}

function ValidatedInterview({
    candidateId,
    interviewId,
    candidateName,
    interviewTitle,
    interviewDesc,
}: ValidatedInterviewProps) {
    const navigate = useNavigate();
    const { state, actions } = useInterviewSocket(candidateId, interviewId);

    const handleStart = async () => {
        try {
            await actions.startInterview();
            toast.success("Connected — interview has started!");
        } catch {
            toast.error("Could not access microphone. Please allow mic permission.");
        }
    };

    const handleFinish = async () => {
        actions.finishInterview();

        try {
            await fetch(`${BACKEND_URL}/api/v2/interview/${interviewId}/finish`, {
                method: "POST",
            });
            toast.success("Interview completed successfully.");
        } catch (err) {
            console.error("Failed to save final interview status:", err);
        }

        navigate("/session/expired");
    };

    return (
        <div className="h-screen w-full bg-slate-50 text-slate-900 flex flex-col items-center p-4 md:p-6 font-sans overflow-hidden">
            {/* Header */}
            <InterviewHeader
                connected={state.connected}
                interviewTitle={interviewTitle}
                candidateName={candidateName}
                elapsedSeconds={state.elapsedSeconds}
                aiStatus={state.aiStatus}
            />

            {/* Main Content */}
            <main className="w-full max-w-5xl flex-1 flex flex-col md:flex-row gap-6 items-stretch min-h-0">
                {/* Left: Candidate profile + AI status */}
                <Card className="flex-1 flex flex-col shadow-sm border-slate-200 overflow-hidden md:w-1/3">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4 shrink-0">
                        <CardTitle className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-1">
                            Your Profile
                        </CardTitle>
                        <h2 className="text-2xl font-bold text-slate-900">
                            {candidateName}
                        </h2>
                        <CardDescription className="text-slate-600 font-medium mt-1">
                            {interviewTitle}
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="flex-1 flex flex-col overflow-y-auto pt-4">
                        {/* {interviewDesc && (
                            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                                {interviewDesc}
                            </p>
                        )} */}

                        {/* Tips for the candidate */}
                        {!state.interviewActive && (
                            <div className="bg-indigo-50/60 rounded-xl p-4 mb-6 border border-indigo-100">
                                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-2">
                                    Quick tips
                                </p>
                                <ul className="text-xs text-indigo-800/80 space-y-1.5 leading-relaxed">
                                    <li className="flex items-start gap-1.5">
                                        <span className="text-indigo-500 mt-0.5">•</span>
                                        Speak clearly and at a natural pace
                                    </li>
                                    <li className="flex items-start gap-1.5">
                                        <span className="text-indigo-500 mt-0.5">•</span>
                                        Use a quiet environment with minimal background noise
                                    </li>
                                    <li className="flex items-start gap-1.5">
                                        <span className="text-indigo-500 mt-0.5">•</span>
                                        Allow the interviewer to finish before responding
                                    </li>
                                    <li className="flex items-start gap-1.5">
                                        <span className="text-indigo-500 mt-0.5">•</span>
                                        Your microphone will be requested when you start
                                    </li>
                                </ul>
                            </div>
                        )}

                        {/* AI Status Orb */}
                        <div className="mt-auto pt-6 border-t border-slate-100 flex flex-col items-center justify-center">
                            <AIStatusOrb status={state.aiStatus} />
                        </div>
                    </CardContent>
                </Card>

                {/* Right: Live transcript */}
                <TranscriptPanel
                    messages={state.messages}
                    candidateName={candidateName}
                />
            </main>

            {/* Bottom Controls */}
            <InterviewControls
                interviewActive={state.interviewActive}
                isMuted={state.isMuted}
                aiStatus={state.aiStatus}
                onStart={handleStart}
                onFinish={handleFinish}
                onToggleMute={actions.toggleMute}
            />
        </div>
    );
}