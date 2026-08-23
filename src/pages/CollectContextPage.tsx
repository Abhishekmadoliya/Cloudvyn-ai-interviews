import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BACKEND_URL } from "@/config/interviewConfig";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Bot, ShieldCheck } from "lucide-react";

const INTERVIEW_ROLES = [
    { value: "Frontend Development", label: "Frontend Development" },
    { value: "Backend Development", label: "Backend Development" },
    { value: "Full-Stack Development", label: "Full-Stack Development" },
    { value: "Mobile Development", label: "Mobile Development" },
    { value: "DevOps & Cloud", label: "DevOps & Cloud" },
    { value: "Data Science & ML/AI", label: "Data Science & ML/AI" },
    { value: "Cyber Security", label: "Cyber Security" },
    { value: "Product & Management", label: "Product & Management" },
    { value: "QA & Testing", label: "QA & Testing" },
    { value: "DSA", label: "Data Structures & Algorithms (DSA)" },
    { value: "Other / General", label: "Other / General" },
];

export function CollectContextPage() {
    const [githubUrl, setGithubUrl] = useState("https://github.com/");
    const [interviewType, setInterviewType] = useState("");
    const [loading, setLoading] = useState(false);
    const [geminiApiKey, setGeminiApiKey] = useState("");
    const [resume, setResume] = useState<File | null>(null);
    const navigate = useNavigate();

    const keyModalref = useRef<HTMLDivElement | null>(null);

    // Load saved API key from sessionStorage
    useEffect(() => {
        const savedKey = sessionStorage.getItem("gemini_api_key");
        if (savedKey) {
            setGeminiApiKey(savedKey);
        }
    }, []);

    const handleContextSubmit = async (githubUrl: string, interviewType: string) => {
        try {
            setLoading(true);

            // Store in sessionStorage (session-only, never stored on server DB)
            const cleanKey = geminiApiKey.trim();
            if (cleanKey) {
                sessionStorage.setItem("gemini_api_key", cleanKey);
            } else {
                sessionStorage.removeItem("gemini_api_key");
            }

            const formData = new FormData();
            formData.append("githubUrl", githubUrl);
            formData.append("interviewType", interviewType);
            if (resume) {
                formData.append("resume", resume);
            }

            const r = await axios.post(`${BACKEND_URL}/api/v2/prev-interview`, formData);
            const data = await r.data;
            toast.success("Interview context loaded!");
            navigate(`/interview/${data.interviewId}`);
        } catch (error: any) {
            console.error("Error submitting interview context:", error);
            toast.error(error.response?.data?.message || error.response?.data?.error || error.message || "Failed to start interview. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    function showkeyModal() {
        if (!githubUrl || githubUrl === "https://github.com/") {
            toast.error("Please enter a valid GitHub URL or username.");
            return;
        }
        if (!interviewType) {
            toast.error("Please select an interview role / topic.");
            return;
        }
        keyModalref.current?.classList.remove("hidden");
    }

    function hidekeyModal() {
        keyModalref.current?.classList.add("hidden");
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
            <Card className="w-full max-w-md border-none bg-transparent shadow-none">
                <CardHeader className="text-center pb-6">
                    <div className="mx-auto w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                        <Bot className="w-6 h-6 text-indigo-600" />
                    </div>
                    <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
                        Interview Setup
                    </CardTitle>
                    <CardDescription className="text-slate-500 mt-2">
                        Provide candidate details to generate a tailored interview.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="githubUrl" className="text-sm font-medium text-slate-700">GitHub Profile URL</Label>
                        <Input
                            id="githubUrl"
                            type="text"
                            placeholder="https://github.com/username"
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                            className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="interviewType" className="text-sm font-medium text-slate-700">Interview Role / Topic</Label>
                        <Select value={interviewType} onValueChange={setInterviewType}>
                            <SelectTrigger id="interviewType" className="w-full bg-white border-slate-200 text-slate-900 focus:ring-indigo-500">
                                <SelectValue placeholder="Select role / topic" />
                            </SelectTrigger>
                            <SelectContent className="bg-white border-slate-200">
                                {INTERVIEW_ROLES.map((role) => (
                                    <SelectItem key={role.value} value={role.value}>
                                        {role.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="resume" className="text-sm font-medium text-slate-700">Resume (Optional)</Label>
                        <Input
                            id="resume"
                            type="file"
                            accept=".pdf,.doc,.docx,.txt"
                            className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 w-full cursor-pointer"
                            onChange={(e) => setResume(e.target.files?.[0] ?? null)}
                        />
                    </div>
                </CardContent>
                <CardFooter className="pt-2 pb-6">
                    <Button
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-md shadow-sm transition-colors cursor-pointer"
                        disabled={!githubUrl || !interviewType || loading}
                        onClick={showkeyModal}
                    >
                        {loading ? "Preparing Interview..." : "Start Interview"}
                    </Button>
                </CardFooter>
            </Card>

            {/* Gemini API Key Modal */}
            <div id="keyModal" className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 hidden" ref={keyModalref}>
                <Card className="w-full max-w-md bg-white border border-slate-200 shadow-xl rounded-xl m-4">
                    <CardHeader className="text-center pb-4">
                        <div className="mx-auto w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                            <Bot className="w-6 h-6 text-indigo-600" />
                        </div>
                        <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
                            Enter your Gemini API key
                        </CardTitle>
                        <CardDescription className="text-slate-500 mt-2 text-xs leading-relaxed">
                            Use your own Gemini API key (from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline font-medium">Google AI Studio</a>), or leave blank to start with the default system key.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2 w-full text-left">
                            <Label htmlFor="geminiApiKey" className="text-sm font-medium text-slate-700">
                                Gemini API Key <span className="text-xs text-slate-400 font-normal">(Optional)</span>
                            </Label>
                            <Input
                                id="geminiApiKey"
                                type="password"
                                placeholder="AIzaSy... (or leave empty to use system key)"
                                value={geminiApiKey}
                                onChange={(e) => setGeminiApiKey(e.target.value)}
                                className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 w-full font-mono text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>We do not store your Gemini keys on our server.</span>
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-3 pt-2 pb-6">
                        <Button
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-md shadow-sm transition-colors cursor-pointer"
                            disabled={loading}
                            onClick={() => handleContextSubmit(githubUrl, interviewType)}
                        >
                            {loading ? "Preparing Interview..." : "Continue to Interview"}
                        </Button>
                        <Button
                            variant="ghost"
                            className="w-full text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            onClick={hidekeyModal}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
export { CollectContextPage as default };
