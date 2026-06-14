import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
    AlertCircle, 
    Clock, 
    Lock, 
    AlertTriangle, 
    Home, 
    RefreshCw 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface ErrorMetadata {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
}

const ERROR_DETAILS: Record<string, ErrorMetadata> = {
    "expired": {
        title: "Session Expired",
        description: "This interview session is no longer active. The link may have expired or the session has already been completed.",
        icon: Clock,
        iconBg: "bg-amber-50 dark:bg-amber-950/20",
        iconColor: "text-amber-600 dark:text-amber-400"
    },
    "not-active": {
        title: "Interview Not Active",
        description: "This interview session is not active yet. Please wait until the interviewer starts the session or check the schedule.",
        icon: Lock,
        iconBg: "bg-blue-50 dark:bg-blue-950/20",
        iconColor: "text-blue-600 dark:text-blue-400"
    },
    "not-found": {
        title: "Session Not Found",
        description: "The interview session ID provided does not match any active sessions in our system. Please verify the URL and try again.",
        icon: AlertTriangle,
        iconBg: "bg-red-50 dark:bg-red-950/20",
        iconColor: "text-red-600 dark:text-red-400"
    }
};

const DEFAULT_ERROR: ErrorMetadata = {
    title: "Session Error",
    description: "An unexpected error occurred while loading or initializing the interview session. Please contact support if this persists.",
    icon: AlertCircle,
    iconBg: "bg-slate-100 dark:bg-slate-800/50",
    iconColor: "text-slate-600 dark:text-slate-400"
};

export default function SessionError() {
    const { sessionStatus } = useParams();
    const navigate = useNavigate();

    const info = (sessionStatus && ERROR_DETAILS[sessionStatus]) || DEFAULT_ERROR;
    const Icon = info.icon;

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
            <Card className="w-full max-w-md border-none bg-transparent shadow-none">
                <CardHeader className="text-center pb-6">
                    <div className={`mx-auto w-16 h-16 ${info.iconBg} rounded-full flex items-center justify-center mb-4 transition-all duration-300`}>
                        <Icon className={`w-8 h-8 ${info.iconColor}`} />
                    </div>
                    <CardTitle className="text-2xl font-bold tracking-tight text-slate-900 leading-tight">
                        {info.title}
                    </CardTitle>
                    <CardDescription className="text-slate-500 mt-2 text-sm leading-relaxed">
                        {info.description}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2 pt-2 pb-6">
                    <Button 
                        onClick={() => navigate("/")} 
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-md shadow-sm transition-colors flex items-center justify-center gap-2"
                    >
                        <Home className="w-4 h-4" />
                        Go to Home
                    </Button>
                    <Button 
                        variant="outline"
                        onClick={() => window.location.reload()} 
                        className="w-full border-slate-200 text-slate-700 hover:bg-slate-100 font-medium py-2 rounded-md transition-colors flex items-center justify-center gap-2"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Retry Loading
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}