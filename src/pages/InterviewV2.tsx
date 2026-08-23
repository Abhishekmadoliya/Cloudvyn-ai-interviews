import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { BACKEND_URL, WEBSOCKET_URL } from "@/config/interviewConfig";
import {
    Mic,
    MicOff,
    PhoneOff,
    Play,
    Volume2,
    User,
    Bot,
    Wifi,
    KeyRound,
    CheckCircle2,
    ShieldCheck,
    X,
    ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Message = {
    role: "interviewer" | "candidate";
    text: string;
    finished: boolean;
};

type AIStatus = "idle" | "listening" | "speaking" | "thinking";

export function InterviewPage() {
    const { interviewId } = useParams();
    const navigate = useNavigate();

    // Candidate / Interview context details
    const [candidateName, setCandidateName] = useState<string>("Candidate");
    const [interviewTitle, setInterviewTitle] = useState<string>("Technical Interview");
    const [interviewDesc, setInterviewDesc] = useState<string>("");

    // App state
    const [connected, setConnected] = useState(false);
    const [interviewActive, setInterviewActive] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [aiStatus, setAiStatus] = useState<AIStatus>("idle");
    const [messages, setMessages] = useState<Message[]>([]);

    // API Key State & Modal
    const [apiKey, setApiKey] = useState<string>("");
    const [tempApiKey, setTempApiKey] = useState<string>("");
    const [showKeyModal, setShowKeyModal] = useState<boolean>(false);

    // Audio & WebSocket references
    const wsRef = useRef<WebSocket | null>(null);
    const micStreamRef = useRef<MediaStream | null>(null);
    const micContextRef = useRef<AudioContext | null>(null);
    const micProcessorRef = useRef<ScriptProcessorNode | null>(null);

    const playbackContextRef = useRef<AudioContext | null>(null);
    const nextPlaybackTimeRef = useRef<number>(0);
    const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const isMutedRef = useRef<boolean>(false);

    const transcriptEndRef = useRef<HTMLDivElement | null>(null);

    // Load candidate API key from sessionStorage
    useEffect(() => {
        const saved = sessionStorage.getItem("gemini_api_key") || "";
        setApiKey(saved);
        setTempApiKey(saved);
    }, []);

    // Fetch Candidate & Interview details on mount
    useEffect(() => {
        if (!interviewId) return;

        fetch(`${BACKEND_URL}/api/v2/interview/${interviewId}`)
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load interview context.");
                return res.json();
            })
            .then((data) => {
                if (data.success && data.candidate) {
                    setCandidateName(data.candidate.name || "Candidate");
                    if (data.candidate.interview) {
                        setInterviewTitle(data.candidate.interview.title || "Technical Interview");
                        setInterviewDesc(data.candidate.interview.description || "");
                    }
                }
            })
            .catch((err) => {
                console.error("Error loading interview details:", err);
                toast.error("Failed to load interview. Please verify the URL.");
            });
    }, [interviewId]);

    // Keep mute ref in sync to read inside callbacks without re-bind
    useEffect(() => {
        isMutedRef.current = isMuted;
    }, [isMuted]);

    // Scroll to bottom on new message transcript updates
    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Clean up audio and socket on unmount
    useEffect(() => {
        return () => {
            cleanupConnections();
        };
    }, []);

    // Base64 to ArrayBuffer converter
    const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
        const binaryString = window.atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    };

    // Safe base64 encoding for PCM float32 conversion
    const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
        let binary = "";
        const bytes = new Uint8Array(buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]!);
        }
        return window.btoa(binary);
    };

    // Clean up and stop all audio contexts / streams
    const cleanupConnections = () => {
        // Stop recording
        if (micProcessorRef.current) {
            try {
                micProcessorRef.current.disconnect();
            } catch (e) { }
            micProcessorRef.current = null;
        }
        if (micStreamRef.current) {
            micStreamRef.current.getTracks().forEach((track) => track.stop());
            micStreamRef.current = null;
        }
        if (micContextRef.current) {
            try {
                micContextRef.current.close();
            } catch (e) { }
            micContextRef.current = null;
        }

        // Stop playback
        activeSourcesRef.current.forEach((source) => {
            try {
                source.stop();
            } catch (e) { }
        });
        activeSourcesRef.current.clear();
        if (playbackContextRef.current) {
            try {
                playbackContextRef.current.close();
            } catch (e) { }
            playbackContextRef.current = null;
        }

        // Close socket
        if (wsRef.current) {
            try {
                wsRef.current.close();
            } catch (e) { }
            wsRef.current = null;
        }

        setConnected(false);
        setInterviewActive(false);
        setAiStatus("idle");
    };

    // Handle incoming audio chunk from backend (PCM 24kHz, 16-bit, Mono)
    const handleIncomingAudio = (base64Audio: string) => {
        if (!playbackContextRef.current) return;

        try {
            const ctx = playbackContextRef.current;
            if (!ctx) return;
            const arrayBuf = base64ToArrayBuffer(base64Audio);
            const int16Array = new Int16Array(arrayBuf);
            const float32Array = new Float32Array(int16Array.length);

            // Convert Int16 PCM back to Float32 [-1.0, 1.0]
            for (let i = 0; i < int16Array.length; i++) {
                float32Array[i] = (int16Array[i] ?? 0) / 32768.0;
            }

            // Create AudioBuffer: 1 channel, sample rate 24000
            const audioBuffer = ctx.createBuffer(1, float32Array.length, 24000);
            audioBuffer.getChannelData(0).set(float32Array);

            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(ctx.destination);

            const now = ctx.currentTime;
            const startTime = Math.max(now, nextPlaybackTimeRef.current);
            source.start(startTime);

            nextPlaybackTimeRef.current = startTime + audioBuffer.duration;

            activeSourcesRef.current.add(source);
            source.onended = () => {
                activeSourcesRef.current.delete(source);
                if (activeSourcesRef.current.size === 0) {
                    setAiStatus("listening");
                }
            };

            setAiStatus("speaking");
        } catch (err) {
            console.error("Failed to play back audio chunk:", err);
        }
    };

    // Handle turn interruption (AI stops speaking immediately)
    const handleInterruption = () => {
        console.log("Muting playing voices due to interruption...");
        activeSourcesRef.current.forEach((src) => {
            try {
                src.stop();
            } catch (e) { }
        });
        activeSourcesRef.current.clear();
        if (playbackContextRef.current) {
            nextPlaybackTimeRef.current = playbackContextRef.current.currentTime;
        }
        setAiStatus("listening");
    };

    // Save key in modal
    const handleSaveKey = () => {
        const trimmed = tempApiKey.trim();
        if (trimmed) {
            sessionStorage.setItem("gemini_api_key", trimmed);
            setApiKey(trimmed);
            toast.success("Custom Gemini API key saved for this session.");
        } else {
            sessionStorage.removeItem("gemini_api_key");
            setApiKey("");
            toast.info("Using system default Gemini API key.");
        }
        setShowKeyModal(false);
    };

    // Start Audio Interview Session
    const startInterview = async () => {
        cleanupConnections();

        try {
            // 1. Initialize recording stream
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            });
            micStreamRef.current = stream;

            // 2. Initialize Recording AudioContext at 16kHz
            const micCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 16000,
            });
            micContextRef.current = micCtx;

            const sourceNode = micCtx.createMediaStreamSource(stream);
            const processorNode = micCtx.createScriptProcessor(4096, 1, 1);
            micProcessorRef.current = processorNode;

            sourceNode.connect(processorNode);
            processorNode.connect(micCtx.destination);

            // 3. Initialize Playback AudioContext at 24kHz
            const playCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 24000,
            });
            playbackContextRef.current = playCtx;
            nextPlaybackTimeRef.current = playCtx.currentTime;

            // 4. Connect WebSocket with apiKey parameter
            const currentApiKey = sessionStorage.getItem("gemini_api_key") || apiKey || "";
            const wsUrl = `${WEBSOCKET_URL}?interviewId=${interviewId}&apiKey=${encodeURIComponent(currentApiKey)}`;
            const ws = new WebSocket(wsUrl);
            wsRef.current = ws;

            ws.onopen = () => {
                console.log("WebSocket connected. Starting recording handler...");
                setConnected(true);
                setInterviewActive(true);
                setAiStatus("thinking");
                toast.success("Connected to Interviewer API");

                // Bind microphone processing
                processorNode.onaudioprocess = (event) => {
                    if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) return;

                    const inputData = event.inputBuffer.getChannelData(0);
                    const pcmBuffer = new Int16Array(inputData.length);

                    // Float32 -> Int16 PCM conversion
                    for (let i = 0; i < inputData.length; i++) {
                        const s = Math.max(-1, Math.min(1, inputData[i] ?? 0));
                        pcmBuffer[i] = s < 0 ? s * 32768 : s * 32767;
                    }

                    const base64PCM = arrayBufferToBase64(pcmBuffer.buffer);
                    ws.send(
                        JSON.stringify({
                            type: "audio",
                            data: base64PCM,
                            mimeType: "audio/pcm",
                        })
                    );
                };
            };

            ws.onmessage = (event) => {
                try {
                    const payload = JSON.parse(event.data);

                    if (payload.type === "status") {
                        if (payload.status === "ready") {
                            setAiStatus("speaking");
                        } else if (payload.status === "listening") {
                            setAiStatus("listening");
                        }
                    }

                    if (payload.type === "audio") {
                        handleIncomingAudio(payload.data);
                    }

                    if (payload.type === "interrupted") {
                        handleInterruption();
                    }

                    if (payload.type === "transcript") {
                        const { role, text, finished } = payload;
                        if (!text && !finished) return;

                        setMessages((prev) => {
                            if (prev.length === 0) {
                                return [{ role, text, finished }];
                            }
                            const last = prev[prev.length - 1]!;
                            // If the last message is streaming from the same role, append
                            if (last.role === role && !last.finished) {
                                const copy = [...prev];
                                copy[copy.length - 1] = {
                                    role,
                                    text: last.text + text,
                                    finished,
                                };
                                return copy;
                            } else {
                                // Add a new message
                                return [...prev, { role, text, finished }];
                            }
                        });
                    }

                    if (payload.type === "error") {
                        toast.error(payload.message || "Gemini session error occurred.");
                    }
                } catch (parseErr) {
                    console.error("Failed to parse websocket message:", parseErr);
                }
            };

            ws.onclose = () => {
                console.log("WebSocket server connection closed");
                cleanupConnections();
            };

            ws.onerror = (err) => {
                console.error("WebSocket error:", err);
                toast.error("Connection error. Please try starting again.");
                cleanupConnections();
            };
        } catch (err: any) {
            console.error("Failed to start voice stream:", err);
            toast.error("Could not access microphone. Please allow mic permission.");
            cleanupConnections();
        }
    };

    // End interview, notify backend database to set COMPLETED, and go back
    const finishInterview = async () => {
        cleanupConnections();

        try {
            await fetch(`${BACKEND_URL}/api/v2/interview/${interviewId}/finish`, {
                method: "POST",
            });
            toast.success("Interview successfully completed and status saved.");
            navigate("/");
        } catch (err) {
            console.error("Failed to save final interview status:", err);
            navigate("/");
        }
    };

    return (
        <div className="h-screen w-full bg-slate-50 text-slate-900 flex flex-col items-center p-4 md:p-6 font-sans overflow-hidden">
            {/* Header bar */}
            <header className="w-full max-w-5xl flex items-center justify-between pb-4 mb-4 border-b border-slate-200 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center font-bold text-lg text-indigo-700 shadow-sm border border-indigo-200">
                        <Bot className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="font-bold text-xl tracking-tight text-slate-900">Live Voice Interviewer</h1>
                        <p className="text-xs text-slate-500">Powered by Gemini Realtime API</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* API Key Status Badge */}
                    <button
                        onClick={() => {
                            setTempApiKey(apiKey);
                            setShowKeyModal(true);
                        }}
                        className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Click to view or change your Gemini API key"
                    >
                        <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{apiKey ? `Key: ••••${apiKey.slice(-4)}` : "System Key"}</span>
                    </button>

                    {/* Server connection indicator */}
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                        <span className="flex h-2.5 w-2.5 relative">
                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${connected ? "bg-emerald-400" : "bg-rose-400"}`}></span>
                            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${connected ? "bg-emerald-500" : "bg-rose-500"}`}></span>
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                            {connected ? "Server Connected" : "Disconnected"}
                        </span>
                    </div>
                </div>
            </header>

            {/* Main Interactive Grid */}
            <main className="w-full max-w-5xl flex-1 flex flex-col md:flex-row gap-6 items-stretch min-h-0">
                {/* Left Side: Candidate and Status Card */}
                <Card className="flex-1 flex flex-col shadow-sm border-slate-200 overflow-hidden md:w-1/3 bg-white">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4 shrink-0">
                        <CardTitle className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-1">Candidate Profile</CardTitle>
                        <h2 className="text-2xl font-bold text-slate-900">{candidateName}</h2>
                        <CardDescription className="text-slate-600 font-medium mt-1">{interviewTitle}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col pt-4">
                        <div className="mt-auto pt-6 border-t border-slate-100 flex flex-col items-center justify-center">
                            <span className="text-xs font-semibold text-slate-500 mb-6 uppercase tracking-wider">Interviewer Status</span>

                            <div className="relative flex items-center justify-center w-32 h-32 mb-4">
                                <div className={`absolute inset-0 rounded-full transition-all duration-700 ${aiStatus === "speaking" ? "bg-emerald-100 scale-110 animate-pulse" :
                                    aiStatus === "listening" ? "bg-indigo-100 scale-100" :
                                        aiStatus === "thinking" ? "bg-amber-100 scale-105 animate-pulse" : "bg-slate-100 scale-90"
                                    }`}></div>

                                <div className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center border-4 transition-all duration-500 bg-white ${aiStatus === "speaking" ? "border-emerald-400 text-emerald-600 shadow-lg shadow-emerald-200/50" :
                                    aiStatus === "listening" ? "border-indigo-400 text-indigo-600 shadow-md shadow-indigo-200/50" :
                                        aiStatus === "thinking" ? "border-amber-400 text-amber-600 shadow-md shadow-amber-200/50" : "border-slate-200 text-slate-400"
                                    }`}>
                                    {aiStatus === "speaking" ? <Volume2 className="w-10 h-10 animate-bounce" /> :
                                        aiStatus === "listening" ? <Mic className="w-10 h-10" /> :
                                            aiStatus === "thinking" ? <Wifi className="w-10 h-10 animate-pulse" /> : <Bot className="w-10 h-10" />}
                                </div>
                            </div>

                            <span className={`text-base font-bold uppercase tracking-wider transition-all duration-300 ${aiStatus === "speaking" ? "text-emerald-600" :
                                aiStatus === "listening" ? "text-indigo-600" :
                                    aiStatus === "thinking" ? "text-amber-600" : "text-slate-500"
                                }`}>
                                {aiStatus === "speaking" ? "Speaking..." :
                                    aiStatus === "listening" ? "Listening..." :
                                        aiStatus === "thinking" ? "Thinking..." : "Idle"}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Right Side: Transcript panel */}
                <Card className="flex-[2] flex flex-col shadow-sm border-slate-200 overflow-hidden bg-white">
                    <CardHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
                        <CardTitle className="text-base font-bold text-slate-800 m-0">Live Transcript</CardTitle>
                        <span className="text-xs font-medium text-slate-500 bg-slate-200/50 px-2.5 py-1 rounded-full">{messages.length} exchanges</span>
                    </CardHeader>

                    {/* Scrollable conversation bubble panel */}
                    <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
                        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 w-full">
                            {messages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center p-8">
                                    <Bot className="w-16 h-16 text-slate-200 mb-4" />
                                    <p className="text-base font-medium text-slate-500">Click "Start Interview Session" to connect and begin your conversation.</p>
                                </div>
                            ) : (
                                messages.map((msg, index) => {
                                    const isInterviewer = msg.role === "interviewer";
                                    return (
                                        <div
                                            key={index}
                                            className={`flex gap-3 max-w-[85%] ${isInterviewer ? "self-start" : "self-end flex-row-reverse"}`}
                                        >
                                            <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center shadow-sm border ${isInterviewer ? "bg-white border-slate-200 text-indigo-600" : "bg-indigo-600 border-indigo-700 text-white"
                                                }`}>
                                                {isInterviewer ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                                            </div>
                                            <div className={`px-4 py-3 text-sm leading-relaxed text-left shadow-sm border ${isInterviewer
                                                ? "bg-white text-slate-800 rounded-2xl rounded-tl-none border-slate-200"
                                                : "bg-indigo-50 text-indigo-900 rounded-2xl rounded-tr-none border-indigo-100"
                                                }`}>
                                                <p className="font-bold text-xs opacity-70 mb-1">
                                                    {isInterviewer ? "Interviewer" : candidateName}
                                                </p>
                                                <p className="whitespace-pre-wrap">{msg.text || "..."}</p>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={transcriptEndRef} />
                        </div>
                    </CardContent>
                </Card>
            </main>

            {/* Bottom Controls */}
            <footer className="w-full max-w-5xl flex items-center justify-center gap-4 pt-4 mt-2 shrink-0">
                {!interviewActive ? (
                    <Button
                        onClick={startInterview}
                        size="lg"
                        className="px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full shadow-md transition-all flex items-center gap-2 h-14 text-base cursor-pointer"
                    >
                        <Play className="w-5 h-5 fill-current" />
                        Start Interview Session
                    </Button>
                ) : (
                    <div className="flex items-center gap-4">
                        {/* Mute button */}
                        <Button
                            onClick={() => setIsMuted(!isMuted)}
                            variant={isMuted ? "destructive" : "outline"}
                            size="icon"
                            className={`h-14 w-14 rounded-full shadow-sm border-2 cursor-pointer ${isMuted
                                ? "bg-rose-100 text-rose-600 border-rose-200 hover:bg-rose-200 hover:text-rose-700"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                                }`}
                            title={isMuted ? "Unmute Mic" : "Mute Mic"}
                        >
                            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                        </Button>

                        {/* End Interview button */}
                        <Button
                            onClick={finishInterview}
                            variant="destructive"
                            size="lg"
                            className="px-8 font-semibold rounded-full shadow-md transition-all flex items-center gap-2 h-14 text-base cursor-pointer"
                        >
                            <PhoneOff className="w-5 h-5" />
                            End & Save Interview
                        </Button>
                    </div>
                )}
            </footer>

            {/* In-Session API Key Modal */}
            {showKeyModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-md bg-white border border-slate-200 shadow-xl rounded-xl">
                        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <KeyRound className="w-5 h-5 text-indigo-600" />
                                <CardTitle className="text-lg font-bold text-slate-900">Gemini API Key Settings</CardTitle>
                            </div>
                            <button
                                onClick={() => setShowKeyModal(false)}
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="modalApiKey" className="text-xs font-semibold text-slate-700">
                                    Your Google Gemini API Key
                                </Label>
                                <Input
                                    id="modalApiKey"
                                    type="password"
                                    placeholder="AIzaSy... (Leave blank to use system key)"
                                    value={tempApiKey}
                                    onChange={(e) => setTempApiKey(e.target.value)}
                                    className="bg-slate-50 border-slate-200 text-slate-900 font-mono text-sm h-10"
                                />
                            </div>

                            <div className="text-xs text-slate-500 space-y-1.5">
                                <p>
                                    • If provided, your voice interview connects using your personal Gemini API key.
                                </p>
                                <p>
                                    • If blank, the interview automatically uses the default system key.
                                </p>
                                <a
                                    href="https://aistudio.google.com/app/apikey"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium pt-1"
                                >
                                    Get key from Google AI Studio <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>We do not store your Gemini API key on our database.</span>
                            </div>
                        </CardContent>

                        <div className="flex gap-2.5 px-6 pb-6 pt-1">
                            <Button
                                onClick={handleSaveKey}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium h-10 rounded-lg cursor-pointer"
                            >
                                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                                Save Key
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={() => setShowKeyModal(false)}
                                className="text-slate-600 hover:bg-slate-100 h-10 rounded-lg cursor-pointer"
                            >
                                Cancel
                            </Button>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}

export { InterviewPage as default };
