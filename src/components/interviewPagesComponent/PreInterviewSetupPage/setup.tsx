
import React, { useState } from "react";
import './setup.css'
import {
    Brain,
    Target,
    GraduationCap,
    Clock,
    ArrowRight,
    ArrowLeft,
    Plus,
    X,
    Mic,
    Video,
    FileText,
    Globe,
    Database,
    Layers,
    Smartphone,
    Cpu,
    BarChart3,
    Shield,
    Briefcase,
    FlaskConical,
    Star,
    Settings,
    Zap,
    MessageSquare,
    Users,
    HelpCircle,
    CheckCircle2,
} from "lucide-react";
// import { getToken } from '@/services/getFirebaseid';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";




// ─── static data ──────────────────────────────────────────────────────────────

const CATEGORIES = [
    { id: "frontend", label: "Frontend\nDevelopment", icon: Globe },
    { id: "backend", label: "Backend\nDevelopment", icon: Database },
    { id: "fullstack", label: "Full-Stack\nDevelopment", icon: Layers },
    { id: "mobile", label: "Mobile\nDevelopment", icon: Smartphone },
    { id: "devops", label: "DevOps &\nCloud", icon: Cpu },
    { id: "datascience", label: "Data Science\n& ML/AI", icon: BarChart3 },
    { id: "cybersecurity", label: "Cyber\nSecurity", icon: Shield },
    { id: "management", label: "Product &\nManagement", icon: Briefcase },
    { id: "qa", label: "QA &\nTesting", icon: FlaskConical },
    { id: "other", label: "Other /\nGeneral", icon: Star },
];

const EXPERIENCE_OPTIONS = [
    { id: "0-1", label: "0 – 1 yr", sub: "Fresher / Intern" },
    { id: "1-3", label: "1 – 3 yrs", sub: "Junior" },
    { id: "3-5", label: "3 – 5 yrs", sub: "Mid-Level" },
    { id: "5-8", label: "5 – 8 yrs", sub: "Senior" },
    { id: "8+", label: "8+ yrs", sub: "Lead / Principal" },
];

type AccentColor = 'blue' | 'pink' | 'violet' | 'emerald';

interface DifficultyOption {
    id: string;
    label: string;
    sub: string;
    accent: AccentColor;
}

const DIFFICULTY_OPTIONS: DifficultyOption[] = [
    { id: "beginner", label: "Beginner", sub: "Basics & concepts", accent: "emerald" },
    { id: "intermediate", label: "Intermediate", sub: "Real-world depth", accent: "blue" },
    { id: "advanced", label: "Advanced", sub: "Expert-level grilling", accent: "pink" },
    { id: "mixed", label: "Mixed", sub: "Adaptive difficulty", accent: "violet" },
];

const DURATION_OPTIONS = [10, 15, 20, 30, 45, 60];

const INTERVIEW_FORMAT = [
    { id: "voice", label: "Voice Only", sub: "Mic — no camera", icon: Mic },
    { id: "video", label: "Voice + Video", sub: "Mic + webcam on", icon: Video },
    { id: "text", label: "Text / Written", sub: "Type your answers", icon: FileText },
];

const SOFT_SKILLS = [
    { id: "communication", label: "Communication", icon: MessageSquare },
    { id: "teamwork", label: "Teamwork", icon: Users },
    { id: "leadership", label: "Leadership", icon: Star },
    { id: "problemsolving", label: "Problem Solving", icon: HelpCircle },
];

const STEPS = [
    { id: 1, label: "Target Role" },
    { id: 2, label: "Category" },
    { id: 3, label: "Skills & Topics" },
    { id: 4, label: "Custom Questions" },
    { id: 5, label: "System Design" },
    { id: 6, label: "Format" },
    { id: 7, label: "Experience" },
    { id: 8, label: "Difficulty" },
    { id: 9, label: "Duration" },
    { id: 10, label: "About Interview" },
];

// accent colour maps (solid Tailwind tokens, no opacity tricks on text)
const ACCENT: Record<AccentColor, {
    icon: string;
    iconOff: string;
    card: string;
    dot: string;
    chip: string;
}> = {
    blue: {
        icon: "bg-blue-600 text-white shadow-blue-600/30",
        iconOff: "bg-secondary dark:bg-white/5 text-muted-foreground dark:text-slate-400",
        card: "border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-foreground dark:text-white",
        dot: "bg-blue-500",
        chip: "border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300",
    },
    pink: {
        icon: "bg-pink-500 text-white shadow-pink-500/30",
        iconOff: "bg-secondary dark:bg-white/5 text-muted-foreground dark:text-slate-400",
        card: "border-pink-500 bg-pink-50 dark:bg-pink-500/10 text-foreground dark:text-white",
        dot: "bg-pink-500",
        chip: "border-pink-500 bg-pink-50 dark:bg-pink-500/15 text-pink-700 dark:text-pink-300",
    },
    violet: {
        icon: "bg-violet-500 text-white shadow-violet-500/30",
        iconOff: "bg-secondary dark:bg-white/5 text-muted-foreground dark:text-slate-400",
        card: "border-violet-500 bg-violet-50 dark:bg-violet-500/10 text-foreground dark:text-white",
        dot: "bg-violet-500",
        chip: "border-violet-500 bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300",
    },
    emerald: {
        icon: "bg-emerald-500 text-white shadow-emerald-500/30",
        iconOff: "bg-secondary dark:bg-white/5 text-muted-foreground dark:text-slate-400",
        card: "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-foreground dark:text-white",
        dot: "bg-emerald-500",
        chip: "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    },
};


// ─── main component ───────────────────────────────────────────────────────────

interface InterviewContext {
    targetRole: string;
    category: string;
    skills: string[];
    topics: string[];
    customQuestions: string[];
    wantsSystemDesign: string | null;
    format: string;
    experience: string;
    difficulty: string;
    duration: number;
    softSkills: string[];
    interviewDescription: string;
}

export default function AboutInterview() {
    const [step, setStep] = useState(1);
    const [direction, setDirection] = useState(1);
    const [error, setError] = useState("");
    const [shake, setShake] = useState(false);
    const router = useNavigate();

    // Pre-fill targetRole from the slug-derived interviewName
    const [ctx, setCtx] = useState<InterviewContext>({
        targetRole: "",
        category: "",
        skills: [],
        topics: [],
        customQuestions: [],
        wantsSystemDesign: null,
        format: "",
        experience: "",
        difficulty: "",
        duration: 20,
        softSkills: [],
        interviewDescription: "",
    });

    console.log("ctx", ctx);


    // chip inputs
    const [skillInput, setSkillInput] = useState("");
    const [topicInput, setTopicInput] = useState("");
    const [questionInput, setQuestionInput] = useState("");

    // helpers
    const setSingle = (field: keyof InterviewContext, value: any) => {
        setError("");
        setCtx((p) => ({ ...p, [field]: value }));
    };

    const addChip = (field: 'skills' | 'topics' | 'customQuestions', rawValue: string, resetFn: (v: string) => void) => {
        const v = rawValue.trim();
        if (v && !ctx[field].includes(v))
            setCtx((p) => ({ ...p, [field]: [...p[field], v] }));
        resetFn("");
    };

    const removeChip = (field: 'skills' | 'topics' | 'customQuestions', value: string) =>
        setCtx((p) => ({ ...p, [field]: p[field].filter((x: string) => x !== value) }));

    const toggleArr = (field: 'softSkills', value: string) =>
        setCtx((p) => ({
            ...p,
            [field]: p[field].includes(value)
                ? p[field].filter((x: string) => x !== value)
                : [...p[field], value],
        }));

    // per-step validation — returns an error string or ""
    const validate = () => {
        switch (step) {
            case 1: return ctx.targetRole.trim() ? "" : "Please enter the role you are targeting.";
            case 2: return ctx.category ? "" : "Please select a category to continue.";
            case 6: return ctx.format ? "" : "Please choose an interview format.";
            case 7: return ctx.experience ? "" : "Please select your experience level.";
            case 8: return ctx.difficulty ? "" : "Please select a difficulty level.";
            default: return "";
        }
    };

    // navigation
    const nav = (delta: number) => {
        if (delta > 0) {
            const msg = validate();
            if (msg) {
                setError(msg);
                setShake(true);
                setTimeout(() => setShake(false), 500);
                return;
            }
        }
        setError("");
        setDirection(delta);
        setStep((s) => Math.min(Math.max(s + delta, 1), STEPS.length));
    };

    const progress = ((step - 1) / (STEPS.length - 1)) * 100;


    async function startInterview() {
        try {


            const interviewId = typeof crypto !== 'undefined' && crypto.randomUUID
                ? crypto.randomUUID()
                : Math.random().toString(36).substring(2, 15);

            const payload = {
                interviewId: interviewId,
                category: ctx.category,
                interviewType: ctx.format,
                difficultyLevel: ctx.difficulty,
                duration: ctx.duration,
                softSkills: ctx.softSkills,
                interviewDescription: ctx.interviewDescription,
                targetRole: ctx.targetRole,
                skills: ctx.skills,
                topics: ctx.topics,
                customQuestions: ctx.customQuestions,
                wantsSystemDesign: ctx.wantsSystemDesign,
                format: ctx.format,
                experience: ctx.experience,
                startTime: new Date().toISOString()
            };

            console.log("Starting interview:", payload);

            // const token = await getToken();
            const res = await axios.post(`${process.env.NEXT_PUBLIC_SERVER_URL}/api/interview/practice-interview-code`, payload, {
                headers: {
                    // Authorization: `Bearer ${token}`
                }
            });

            if (res.data.success) {
                router(`/interview/${res.data.data.practiceCode}`);
            }

            else {
                toast.error("interview could not start, please try again later");
            }

            console.log("Interview started:", res.data);
        } catch (error) {
            toast.error("interview could not start, please try again later");
        }

    }


    const JOB_ROLES = [
        { id: "frontend", label: "Frontend Development", icon: "Globe" },
        { id: "backend", label: "Backend Development", icon: "Database" },
        { id: "fullstack", label: "Full-Stack Development", icon: "Layers" },
        { id: "mobile", label: "Mobile Development", icon: "Smartphone" },
        { id: "devops", label: "DevOps & Cloud", icon: "Cpu" },
        { id: "datascience", label: "Data Science & ML/AI", icon: "BarChart3" },
        { id: "cybersecurity", label: "Cyber Security", icon: "Shield" },
        { id: "management", label: "Product & Management", icon: "Briefcase" },
        { id: "qa", label: "QA & Testing", icon: "FlaskConical" },
        { id: "other", label: "Other / General", icon: "Star" },
    ];
    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-background dark:bg-[#0a0a0a] transition-colors duration-500 [&_button]:cursor-pointer [&_input]:cursor-text [&_textarea]:cursor-text">
            <style>{`
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-6px); }
                    20%, 40%, 60%, 80% { transform: translateX(6px); }
                }
                .animate-shake {
                    animation: shake 0.4s ease-in-out;
                }
            `}</style>

            {/* ambient glow — decorative */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
                <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-blue-500/5 dark:bg-blue-600/8 blur-[140px] rounded-full" />
                <div className="absolute -bottom-40 left-1/3 w-[600px] h-[300px] bg-pink-500/5 dark:bg-pink-600/8 blur-[120px] rounded-full" />
            </div>

            <div className="relative w-full bg-card dark:bg-[#141414] border-b border-border dark:border-white/10 shadow-sm dark:shadow-xl transition-colors duration-500">

                {/* ── progress bar ── */}
                <div className="h-[3px] bg-secondary dark:bg-white/5">
                    <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    >
                    </div>
                </div>

                {/* ── centred content column ── */}
                <div className="mx-auto w-full max-w-2xl">

                    {/* ── top nav row ── */}
                    <div className="flex items-center justify-between px-6 pt-5 pb-1">
                        <button
                            onClick={() => nav(-1)}
                            disabled={step === 1}
                            aria-label="Go back"
                            className="w-8 h-8 flex items-center justify-center rounded-lg
                                   text-muted-foreground dark:text-slate-500
                                   hover:bg-secondary/30 dark:hover:bg-white/5
                                   hover:text-foreground dark:hover:text-white
                                   transition-all duration-300 disabled:opacity-0 disabled:pointer-events-none"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </button>

                        <span className="text-[10px] font-bold uppercase dark:text-slate-600 transition-colors duration-500">
                            {ctx.targetRole || "AI-INTERVIEW"}
                        </span>

                        <button
                            onClick={() => nav(1)}
                            disabled={step === STEPS.length}
                            className="text-[11px] font-bold uppercase tracking-widest
                                   text-muted-foreground/60 dark:text-slate-500
                                   hover:text-blue-500 dark:hover:text-blue-400
                                   transition-all duration-300 disabled:opacity-0 disabled:pointer-events-none"
                        >
                            SKIP
                        </button>
                    </div>

                    {/* ── step body ── */}
                    <div className="relative px-6 pb-6 pt-4 overflow-hidden" style={{ minHeight: 470, overflowX: "hidden" }}>
                        <div key={step}>
                            {/* step label */}
                            <p className="text-center text-[11px] font-bold uppercase tracking-widest text-blue-500 mb-3">
                                STEP {step} / {STEPS.length}
                            </p>

                            {/* ── 1: Target Role ── */}
                            {step === 1 && (
                                <Shell
                                    title="What role are you targeting?"
                                    sub="Enter the exact job title so the AI can tailor every question."
                                >
                                    <Select
                                        value={ctx.targetRole}
                                        onValueChange={(value) => setSingle("targetRole", value)}
                                    >
                                        <SelectTrigger className="w-full text-base py-6 bg-transparent border-slate-200 focus:ring-blue-500 dark:border-white/10 text-foreground dark:text-white mt-4">
                                            <SelectValue placeholder="Select target role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {JOB_ROLES.map((role) => (
                                                <SelectItem key={role.id} value={role.label}>
                                                    {role.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-muted-foreground/60 dark:text-slate-600 mt-3 transition-colors duration-500">
                                        Press Enter or click Next to continue
                                    </p>
                                </Shell>
                            )}

                            {/* ── 2: Category ── */}
                            {step === 2 && (
                                <Shell title="Which field does this role belong to?">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-2">
                                        {CATEGORIES.map(({ id, label, icon: Icon }) => {
                                            const active = ctx.category === id;
                                            return (
                                                <button
                                                    key={id}
                                                    onClick={() => setSingle("category", id)}
                                                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-300 active:scale-95
                                                        ${active
                                                            ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10 shadow-sm dark:shadow-[0_0_18px_rgba(59,130,246,0.15)]"
                                                            : "border-border dark:border-white/8 bg-background dark:bg-[#0a0a0a] hover:border-blue-400/50 dark:hover:border-white/15"}`}
                                                >
                                                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-300 shadow-sm
                                                        ${active ? "bg-blue-600 shadow-blue-600/30" : "bg-secondary dark:bg-white/5"}`}>
                                                        <Icon className={`w-4 h-4 ${active ? "text-white" : "text-muted-foreground dark:text-slate-400"}`} />
                                                    </div>
                                                    <span className={`text-[11px] font-bold text-center leading-snug whitespace-pre-line transition-colors duration-300
                                                        ${active ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground dark:text-slate-400"}`}>
                                                        {label}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </Shell>
                            )}

                            {/* ── 3: Skills & Topics ── */}
                            {step === 3 && (
                                <Shell
                                    title="What skills & topics should we cover?"
                                    sub="Add the core technical skills and specific topics you want tested."
                                >
                                    <div className="space-y-6">
                                        <div>
                                            <Label>Technical Skills</Label>
                                            <ChipInput
                                                placeholder="e.g. React, Node.js, Docker…"
                                                value={skillInput}
                                                onChange={setSkillInput}
                                                onAdd={() => addChip("skills", skillInput, setSkillInput)}
                                                chips={ctx.skills}
                                                onRemove={(v) => removeChip("skills", v)}
                                                accent="blue"
                                            />
                                        </div>
                                        <div>
                                            <Label>Specific Topics</Label>
                                            <ChipInput
                                                placeholder="e.g. Closures, CAP Theorem, Indexing…"
                                                value={topicInput}
                                                onChange={setTopicInput}
                                                onAdd={() => addChip("topics", topicInput, setTopicInput)}
                                                chips={ctx.topics}
                                                onRemove={(v) => removeChip("topics", v)}
                                                accent="pink"
                                            />
                                        </div>
                                    </div>
                                </Shell>
                            )}

                            {/* ── 4: Custom Questions ── */}
                            {step === 4 && (
                                <Shell
                                    title="Any specific questions you want asked?"
                                    sub='The AI will include these in your interview. Leave empty for full AI generation.'
                                >
                                    <ChipInput
                                        placeholder='"Explain the event loop in Node.js"'
                                        value={questionInput}
                                        onChange={setQuestionInput}
                                        onAdd={() => addChip("customQuestions", questionInput, setQuestionInput)}
                                        chips={ctx.customQuestions}
                                        onRemove={(v) => removeChip("customQuestions", v)}
                                        accent="violet"
                                    />
                                    {ctx.customQuestions.length === 0 && (
                                        <p className="text-xs text-muted-foreground/60 dark:text-slate-600 italic mt-3 transition-colors duration-500">
                                            No custom questions — AI will generate everything automatically.
                                        </p>
                                    )}
                                </Shell>
                            )}

                            {/* ── 5: System Design ── */}
                            {step === 5 && (
                                <Shell
                                    title="Should we include System Design rounds?"
                                    sub="Great for senior engineering roles — architecture, scalability & trade-offs."
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                                        {[
                                            { id: "yes", label: "Yes, include it", icon: Layers, sub: "Add 1–2 design rounds" },
                                            { id: "no", label: "No, skip it", icon: X, sub: "Focus on core coding" },
                                            { id: "only", label: "Only System Design", icon: Settings, sub: "Architecture deep-dive" },
                                        ].map(({ id, label, icon: Icon, sub }) => {
                                            const active = ctx.wantsSystemDesign === id;
                                            return (
                                                <button
                                                    key={id}
                                                    onClick={() => setSingle("wantsSystemDesign", id)}
                                                    className={`flex flex-col items-center gap-2 p-5 rounded-xl border-2 transition-all duration-300 active:scale-95
                                                        ${active
                                                            ? "border-pink-500 bg-pink-50 dark:bg-pink-500/10 shadow-sm dark:shadow-[0_0_18px_rgba(236,72,153,0.15)]"
                                                            : "border-border dark:border-white/8 bg-background dark:bg-[#0a0a0a] hover:border-pink-400/50 dark:hover:border-white/15"}`}
                                                >
                                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 shadow-sm
                                                        ${active ? "bg-pink-500 shadow-pink-500/30" : "bg-secondary dark:bg-white/5"}`}>
                                                        <Icon className={`w-5 h-5 ${active ? "text-white" : "text-muted-foreground dark:text-slate-400"}`} />
                                                    </div>
                                                    <span className={`text-sm font-bold transition-colors duration-300 ${active ? "text-pink-600 dark:text-pink-400" : "text-foreground dark:text-slate-300"}`}>{label}</span>
                                                    <span className="text-[10px] text-muted-foreground/60 dark:text-slate-500 text-center transition-colors duration-500">{sub}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </Shell>
                            )}

                            {/* ── 6: Interview Format ── */}
                            {step === 6 && (
                                <Shell title="How do you want to conduct the interview?">
                                    <div className="grid grid-cols-1 gap-3 mt-4">
                                        {INTERVIEW_FORMAT.map(({ id, label, sub, icon: Icon }) => {
                                            const active = ctx.format === id;
                                            return (
                                                <button
                                                    key={id}
                                                    onClick={() => setSingle("format", id)}
                                                    className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-300 active:scale-[0.98] group
                                                        ${active
                                                            ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10 shadow-sm dark:shadow-[0_0_20px_rgba(59,130,246,0.12)]"
                                                            : "border-border dark:border-white/8 bg-background dark:bg-[#0a0a0a] hover:border-blue-400/50 dark:hover:border-white/15"}`}
                                                >
                                                    <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm
                                                        ${active ? "bg-blue-600 shadow-blue-600/30" : "bg-secondary dark:bg-white/5 group-hover:bg-secondary/80 dark:group-hover:bg-white/10"}`}>
                                                        <Icon className={`w-5 h-5 ${active ? "text-white" : "text-muted-foreground dark:text-slate-400"}`} />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className={`font-bold text-sm transition-colors duration-300 ${active ? "text-blue-600 dark:text-blue-400" : "text-foreground dark:text-slate-300"}`}>{label}</p>
                                                        <p className="text-[11px] text-muted-foreground/60 dark:text-slate-500 mt-0.5 transition-colors duration-500">{sub}</p>
                                                    </div>
                                                    {active && <CheckCircle2 className="w-5 h-5 text-blue-500 shrink-0" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </Shell>
                            )}

                            {/* ── 7: Experience ── */}
                            {step === 7 && (
                                <Shell title="How much experience do you have?">
                                    <div className="grid grid-cols-1 gap-2.5 mt-4">
                                        {EXPERIENCE_OPTIONS.map(({ id, label, sub }) => {
                                            const active = ctx.experience === id;
                                            return (
                                                <button
                                                    key={id}
                                                    onClick={() => setSingle("experience", id)}
                                                    className={`flex items-center gap-4 px-5 py-3.5 rounded-xl border-2 text-left transition-all duration-300 active:scale-[0.98]
                                                        ${active
                                                            ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10 shadow-sm"
                                                            : "border-border dark:border-white/8 bg-background dark:bg-[#0a0a0a] hover:border-blue-400/50 dark:hover:border-white/15"}`}
                                                >
                                                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 transition-all duration-300 ${active ? "bg-blue-500" : "bg-border dark:bg-white/15"}`} />
                                                    <div className="flex-1">
                                                        <span className={`font-bold text-sm transition-colors duration-300 ${active ? "text-blue-600 dark:text-blue-400" : "text-foreground dark:text-slate-300"}`}>{label}</span>
                                                        <span className={`text-xs ml-3 transition-colors duration-300 ${active ? "text-blue-500 dark:text-blue-500" : "text-muted-foreground/60 dark:text-slate-600"}`}>{sub}</span>
                                                    </div>
                                                    {active && <CheckCircle2 className="w-4 h-4 text-blue-500" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </Shell>
                            )}

                            {/* ── 8: Difficulty ── */}
                            {step === 8 && (
                                <Shell title="How tough should the questions be?">
                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                        {DIFFICULTY_OPTIONS.map(({ id, label, sub, accent }) => {
                                            const active = ctx.difficulty === id;
                                            const a = ACCENT[accent];
                                            return (
                                                <button
                                                    key={id}
                                                    onClick={() => setSingle("difficulty", id)}
                                                    className={`flex flex-col items-start gap-1.5 p-4 rounded-xl border-2 text-left transition-all duration-300 active:scale-95
                                                        ${active
                                                            ? a.card + " shadow-sm"
                                                            : "border-border dark:border-white/8 bg-background dark:bg-[#0a0a0a] hover:border-border/80 dark:hover:border-white/15"}`}
                                                >
                                                    <div className={`w-2.5 h-2.5 rounded-full mb-1 transition-all duration-300 ${active ? a.dot : "bg-border dark:bg-white/15"}`} />
                                                    <span className="font-bold text-sm text-foreground dark:text-white transition-colors duration-300">{label}</span>
                                                    <span className="text-[10px] text-muted-foreground/60 dark:text-slate-500 transition-colors duration-500">{sub}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </Shell>
                            )}

                            {/* ── 9: Duration ── */}
                            {step === 9 && (
                                <Shell
                                    title="How long should the interview be?"
                                    sub="Pick a session length that fits your schedule."
                                >
                                    <div className="grid grid-cols-3 gap-3 mt-4">
                                        {DURATION_OPTIONS.map((d) => {
                                            const active = ctx.duration === d;
                                            return (
                                                <button
                                                    key={d}
                                                    onClick={() => setSingle("duration", d)}
                                                    className={`flex flex-col items-center justify-center py-5 rounded-xl border-2 transition-all duration-300 active:scale-95
                                                        ${active
                                                            ? "border-pink-500 bg-pink-50 dark:bg-pink-500/10 shadow-sm dark:shadow-[0_0_18px_rgba(236,72,153,0.12)]"
                                                            : "border-border dark:border-white/8 bg-background dark:bg-[#0a0a0a] hover:border-pink-400/50 dark:hover:border-white/15"}`}
                                                >
                                                    <span className={`text-2xl font-black transition-colors duration-300 ${active ? "text-pink-500 dark:text-pink-400" : "text-muted-foreground dark:text-slate-400"}`}>{d}</span>
                                                    <span className={`text-[10px] mt-0.5 font-bold uppercase tracking-widest transition-colors duration-300 ${active ? "text-pink-500" : "text-muted-foreground/60 dark:text-slate-600"}`}>min</span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* soft skills */}
                                    <div className="mt-6">
                                        <Label>Also assess soft skills? (optional)</Label>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {SOFT_SKILLS.map(({ id, label, icon: Icon }) => {
                                                const active = ctx.softSkills.includes(id);
                                                return (
                                                    <button
                                                        key={id}
                                                        onClick={() => toggleArr("softSkills", id)}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all duration-300 active:scale-95
                                                            ${active
                                                                ? "border-violet-500 bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400"
                                                                : "border-border dark:border-white/10 text-muted-foreground dark:text-slate-500 hover:border-violet-400/50 dark:hover:border-white/20"}`}
                                                    >
                                                        <Icon className="w-3 h-3" />
                                                        {label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </Shell>
                            )}

                            {/* ── 10: Description + Summary ── */}
                            {step === 10 && (
                                <Shell
                                    title="Describe what you want from this interview"
                                    sub="Tell the AI any extra context — tone, company type, focus areas, or anything else."
                                >
                                    <Textarea
                                        autoFocus
                                        rows={4}
                                        placeholder="e.g. Preparing for FAANG backend roles. Focus on distributed systems & real-world problem-solving. Be strict and don't accept vague answers…"
                                        value={ctx.interviewDescription}
                                        onChange={(e) => setSingle("interviewDescription", e.target.value)}
                                        className="w-full bg-background dark:bg-[#0a0a0a] border-slate-200 focus-visible:ring-blue-500 mt-1 resize-none"
                                    />

                                    {/* summary */}
                                    <div className="mt-4 p-5 rounded-xl bg-background dark:bg-[#0a0a0a] border border-border dark:border-white/5 transition-colors duration-500">
                                        <p className="text-[10px] font-bold text-muted-foreground/60 dark:text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2 transition-colors duration-500">
                                            <CheckCircle2 className="w-3 h-3 text-blue-500" />
                                            Your Interview Summary
                                        </p>
                                        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                                            {[
                                                ["Role", ctx.targetRole || "—"],
                                                ["Category", CATEGORIES.find((c) => c.id === ctx.category)?.label.replace("\n", " ") || "—"],
                                                ["Format", ctx.format || "—"],
                                                ["Experience", ctx.experience ? `${ctx.experience} yrs` : "—"],
                                                ["Difficulty", ctx.difficulty || "—"],
                                                ["Duration", ctx.duration ? `${ctx.duration} min` : "—"],
                                                ["Skills", ctx.skills.length ? ctx.skills.slice(0, 3).join(", ") + (ctx.skills.length > 3 ? "…" : "") : "—"],
                                                ["Design", ctx.wantsSystemDesign || "—"],
                                            ].map(([k, v]) => (
                                                <div key={k} className="flex items-baseline gap-2">
                                                    <span className="text-[10px] text-muted-foreground/50 dark:text-slate-600 uppercase font-bold w-20 shrink-0 transition-colors duration-500">{k}</span>
                                                    <span className="text-[11px] text-foreground dark:text-slate-300 font-medium capitalize truncate transition-colors duration-500">{v}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </Shell>
                            )}

                            {/* ── error message ── */}
                            <div>
                                {error && (
                                    <div
                                        key="error"
                                        className="text-center text-xs font-semibold text-red-500 dark:text-red-400 mt-4 mb-0"
                                    >
                                        {error}
                                    </div>
                                )}
                            </div>

                            {/* ── Next / Start button ── */}
                            <div className="mt-5 flex justify-center">
                                <button
                                    onClick={step === STEPS.length ? () => startInterview() : () => nav(1)}
                                    className={`flex items-center gap-3 px-10 py-3.5 rounded-lg
                                               bg-blue-600 hover:bg-blue-500
                                               text-white text-sm font-bold
                                               transition-colors duration-300 active:scale-95
                                               shadow-sm dark:shadow-[0_4px_20px_rgba(59,130,246,0.3)] ${shake ? "animate-shake" : ""}`}
                                >
                                    {step === STEPS.length ? (
                                        <>
                                            <Zap className="w-4 h-4" />
                                            Start AI Interview
                                        </>
                                    ) : (
                                        <>
                                            Next
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* ── dot stepper ── */}
                    <div className="flex items-center justify-center gap-1.5 pb-5">
                        {STEPS.map((s) => (
                            <button
                                key={s.id}
                                onClick={() => {
                                    setDirection(s.id > step ? 1 : -1);
                                    setStep(s.id);
                                }}
                                aria-label={`Go to step ${s.id}: ${s.label}`}
                                className={`rounded-full transition-all duration-300
                                ${step === s.id
                                        ? "w-6 h-2 bg-blue-500"
                                        : s.id < step
                                            ? "w-2 h-2 bg-pink-500"
                                            : "w-2 h-2 bg-border dark:bg-white/10"}`}
                            />
                        ))}
                    </div>

                    <p className="text-center text-[9px] font-bold uppercase tracking-widest text-muted-foreground/40 dark:text-slate-700 pb-4 transition-colors duration-500">
                        Powered by Cloudvyn AI
                    </p>

                </div>{/* end centred column */}
            </div>
        </div>
    );
}

// ─── reusable sub-components ──────────────────────────────────────────────────

interface ShellProps {
    title: string;
    sub?: string;
    children: React.ReactNode;
}

function Shell({ title, sub, children }: ShellProps) {
    return (
        <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground dark:text-white text-center leading-tight mb-1 transition-colors duration-500">
                {title}
            </h1>
            {sub ? (
                <p className="text-xs text-muted-foreground dark:text-slate-400 text-center mb-5 leading-relaxed transition-colors duration-500">{sub}</p>
            ) : (
                <div className="mb-5" />
            )}
            {children}
        </div>
    );
}

function Label({ children }: { children: React.ReactNode }) {
    return (
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 dark:text-slate-500 mb-2 transition-colors duration-500">
            {children}
        </p>
    );
}

interface ChipInputProps {
    placeholder: string;
    value: string;
    onChange: (v: string) => void;
    onAdd: () => void;
    chips: string[];
    onRemove: (v: string) => void;
    accent?: AccentColor;
}

function ChipInput({ placeholder, value, onChange, onAdd, chips, onRemove, accent = "blue" }: ChipInputProps) {
    const a = ACCENT[accent];
    return (
        <div>
            <div className="flex gap-2">
                <Input
                    placeholder={placeholder}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && onAdd()}
                    className="flex-1 bg-background dark:bg-[#0a0a0a] border-slate-200 focus-visible:ring-blue-500"
                />
                <button
                    onClick={onAdd}
                    aria-label="Add"
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors duration-300 shrink-0 active:scale-95"
                >
                    <Plus className="w-4 h-4 text-white" />
                </button>
            </div>
            {chips.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                    {chips.map((chip) => (
                        <span
                            key={chip}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${a.chip}`}
                        >
                            {chip}
                            <button
                                onClick={() => onRemove(chip)}
                                aria-label={`Remove ${chip}`}
                                className="opacity-60 hover:opacity-100 transition-opacity"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}