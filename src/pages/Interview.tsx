import { WEBSOCKET_URL } from "@/config/interviewConfig"
import { useEffect, useRef, useState } from "react"
import { useParams } from "react-router-dom"


type Message = {
    role: "interviewer" | "user";
    content: string;
};


export function InterviewPage() {
    const { interviewId } = useParams()
    const wsRef = useRef<WebSocket | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [connected, setConnected] = useState(false)
    const [messages, setMessages] = useState<any[]>([])
    useEffect(() => {
        console.log(interviewId);

        const ws = new WebSocket(WEBSOCKET_URL)

        ws.onopen = () => {
            setConnected(true)
            console.log("Connected to websocket server");
        }

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);

            setMessages((prev) => [...prev, data]);
        };

        ws.onclose = () => {
            setConnected(false);
        };

        wsRef.current = ws;

        return () => {
            ws.close();
        };

    }, [interviewId])


    const startInterview = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true
            });

            streamRef.current = stream;

            const recorder = new MediaRecorder(stream);

            recorder.ondataavailable = async (event) => {
                if (event.data.size > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        const base64data = (reader.result as string).split(',')[1];
                        wsRef.current?.send(
                            JSON.stringify({
                                type: "audio",
                                data: base64data,
                                mimeType: recorder.mimeType
                            })
                        );
                    };
                    reader.readAsDataURL(event.data);
                }
            };

            recorder.start(250);
            recorderRef.current = recorder;

        } catch (error) {
            console.error("Error starting interview:", error);
        }
    }


    const stopInterview = () => {
        recorderRef.current?.stop();
        streamRef.current?.getTracks().forEach(track => track.stop());
    };
    return (
        <div>
            <h1>Interview Page</h1>
            <p>
                Status:
                {connected ? " Connected" : " Disconnected"}
            </p>
            <button onClick={startInterview}>Start Interview</button>
            <button onClick={stopInterview}>Stop Interview</button>
            {messages.map((msg, i) => (
                <pre key={i}>
                    {JSON.stringify(msg, null, 2)}
                </pre>
            ))}
        </div>
    )
}