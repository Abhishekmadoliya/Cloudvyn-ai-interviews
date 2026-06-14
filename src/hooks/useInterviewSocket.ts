import { useCallback, useEffect, useRef, useState } from "react";
import { WEBSOCKET_URL } from "@/config/interviewConfig";

// ── Types ───────────────────────────────────────────────────────────
export type AIStatus = "idle" | "connecting" | "listening" | "speaking" | "thinking";

export type TranscriptMessage = {
    role: "interviewer" | "candidate";
    text: string;
    finished: boolean;
};

export interface InterviewSocketState {
    connected: boolean;
    interviewActive: boolean;
    isMuted: boolean;
    aiStatus: AIStatus;
    messages: TranscriptMessage[];
    elapsedSeconds: number;
}

export interface InterviewSocketActions {
    startInterview: () => Promise<void>;
    finishInterview: () => void;
    toggleMute: () => void;
}

// ── Helpers ─────────────────────────────────────────────────────────
function arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = "";
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]!);
    }
    return window.btoa(binary);
}

// ── Hook ────────────────────────────────────────────────────────────
export function useInterviewSocket(candidateId: string, interviewId: string) {
    const [connected, setConnected] = useState(false);
    const [interviewActive, setInterviewActive] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [aiStatus, setAiStatus] = useState<AIStatus>("idle");
    const [messages, setMessages] = useState<TranscriptMessage[]>([]);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    const wsRef = useRef<WebSocket | null>(null);
    const micStreamRef = useRef<MediaStream | null>(null);
    const micContextRef = useRef<AudioContext | null>(null);
    const micProcessorRef = useRef<ScriptProcessorNode | null>(null);

    const playbackContextRef = useRef<AudioContext | null>(null);
    const nextPlaybackTimeRef = useRef<number>(0);
    const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const isMutedRef = useRef(false);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // MP3 accumulation state
    const audioChunksRef = useRef<ArrayBuffer[]>([]);
    const isReceivingAudioRef = useRef(false);

    // Keep mute ref in sync
    useEffect(() => {
        isMutedRef.current = isMuted;
    }, [isMuted]);

    // Elapsed timer
    useEffect(() => {
        if (interviewActive) {
            timerRef.current = setInterval(() => {
                setElapsedSeconds((s) => s + 1);
            }, 1000);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [interviewActive]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            cleanup();
        };
    }, []);

    const cleanup = useCallback(() => {
        if (micProcessorRef.current) {
            try { micProcessorRef.current.disconnect(); } catch (_) {}
            micProcessorRef.current = null;
        }
        if (micStreamRef.current) {
            micStreamRef.current.getTracks().forEach((t) => t.stop());
            micStreamRef.current = null;
        }
        if (micContextRef.current) {
            try { micContextRef.current.close(); } catch (_) {}
            micContextRef.current = null;
        }

        activeSourcesRef.current.forEach((s) => {
            try { s.stop(); } catch (_) {}
        });
        activeSourcesRef.current.clear();
        if (playbackContextRef.current) {
            try { playbackContextRef.current.close(); } catch (_) {}
            playbackContextRef.current = null;
        }

        if (wsRef.current) {
            try { wsRef.current.close(); } catch (_) {}
            wsRef.current = null;
        }

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        audioChunksRef.current = [];
        isReceivingAudioRef.current = false;

        setConnected(false);
        setInterviewActive(false);
        setAiStatus("idle");
    }, []);

    /**
     * Decode accumulated MP3 chunks and schedule for gapless playback.
     */
    const playAccumulatedAudio = useCallback(async () => {
        if (!playbackContextRef.current || audioChunksRef.current.length === 0) return;

        const ctx = playbackContextRef.current;

        // Concatenate all binary chunks into a single ArrayBuffer
        const totalLength = audioChunksRef.current.reduce((sum, buf) => sum + buf.byteLength, 0);
        const combined = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of audioChunksRef.current) {
            combined.set(new Uint8Array(chunk), offset);
            offset += chunk.byteLength;
        }
        audioChunksRef.current = [];

        try {
            // decodeAudioData handles MP3/WAV/OGG etc.
            const audioBuffer = await ctx.decodeAudioData(combined.buffer);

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
            console.error("Failed to decode/play MP3 audio:", err);
        }
    }, []);

    const handleInterruption = useCallback(() => {
        activeSourcesRef.current.forEach((src) => {
            try { src.stop(); } catch (_) {}
        });
        activeSourcesRef.current.clear();
        audioChunksRef.current = [];
        isReceivingAudioRef.current = false;
        if (playbackContextRef.current) {
            nextPlaybackTimeRef.current = playbackContextRef.current.currentTime;
        }
        setAiStatus("listening");
    }, []);

    const startInterview = useCallback(async () => {
        cleanup();
        setAiStatus("connecting");

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            });
            micStreamRef.current = stream;

            const micCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 16000,
            });
            micContextRef.current = micCtx;

            const sourceNode = micCtx.createMediaStreamSource(stream);
            const processorNode = micCtx.createScriptProcessor(4096, 1, 1);
            micProcessorRef.current = processorNode;
            sourceNode.connect(processorNode);
            processorNode.connect(micCtx.destination);

            // Playback context at default sample rate — decodeAudioData handles resampling
            const playCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            playbackContextRef.current = playCtx;
            nextPlaybackTimeRef.current = playCtx.currentTime;

            const wsUrl = `${WEBSOCKET_URL}/ws/interview?candidateId=${candidateId}&interviewId=${interviewId}`;
            const ws = new WebSocket(wsUrl);
            ws.binaryType = "arraybuffer"; // Receive binary MP3 chunks as ArrayBuffer
            wsRef.current = ws;

            ws.onopen = () => {
                setConnected(true);
                setInterviewActive(true);
                setAiStatus("thinking");

                processorNode.onaudioprocess = (event) => {
                    if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) return;
                    const inputData = event.inputBuffer.getChannelData(0);
                    const pcmBuffer = new Int16Array(inputData.length);
                    for (let i = 0; i < inputData.length; i++) {
                        const s = Math.max(-1, Math.min(1, inputData[i] ?? 0));
                        pcmBuffer[i] = s < 0 ? s * 32768 : s * 32767;
                    }
                    ws.send(JSON.stringify({
                        type: "audio",
                        data: arrayBufferToBase64(pcmBuffer.buffer),
                        mimeType: "audio/pcm",
                    }));
                };
            };

            ws.onmessage = (event) => {
                try {
                    // Binary message → MP3 audio chunk
                    if (event.data instanceof ArrayBuffer) {
                        if (isReceivingAudioRef.current) {
                            audioChunksRef.current.push(event.data);
                        }
                        return;
                    }

                    // JSON text message
                    const payload = JSON.parse(event.data as string);

                    if (payload.type === "audio_start") {
                        isReceivingAudioRef.current = true;
                        audioChunksRef.current = [];
                        setAiStatus("speaking");
                    }

                    if (payload.type === "audio_end") {
                        isReceivingAudioRef.current = false;
                        playAccumulatedAudio();
                    }

                    if (payload.type === "status" && payload.status === "ready") {
                        setAiStatus("speaking");
                    }

                    if (payload.type === "interrupted") {
                        handleInterruption();
                    }

                    if (payload.type === "transcript") {
                        const { role, text, finished } = payload;
                        setMessages((prev) => {
                            if (prev.length === 0) return [{ role, text, finished }];
                            const last = prev[prev.length - 1]!;
                            if (last.role === role && !last.finished) {
                                const copy = [...prev];
                                copy[copy.length - 1] = {
                                    role,
                                    text: last.text + text,
                                    finished,
                                };
                                return copy;
                            }
                            return [...prev, { role, text, finished }];
                        });
                    }

                    if (payload.type === "error") {
                        console.error("Server error:", payload.message);
                    }
                } catch (parseErr) {
                    console.error("Message handling error:", parseErr);
                }
            };

            ws.onclose = () => {
                cleanup();
            };

            ws.onerror = () => {
                cleanup();
            };
        } catch (err) {
            console.error("Start failed:", err);
            cleanup();
            throw err;
        }
    }, [candidateId, interviewId, cleanup, playAccumulatedAudio, handleInterruption]);

    const finishInterview = useCallback(() => {
        cleanup();
    }, [cleanup]);

    const toggleMute = useCallback(() => {
        setIsMuted((m) => !m);
    }, []);

    const state: InterviewSocketState = {
        connected,
        interviewActive,
        isMuted,
        aiStatus,
        messages,
        elapsedSeconds,
    };

    const actions: InterviewSocketActions = {
        startInterview,
        finishInterview,
        toggleMute,
    };

    return { state, actions };
}
