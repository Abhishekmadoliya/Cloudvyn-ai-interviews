/**
 * Environment configuration for backend API and WebSocket endpoints.
 * Supports process.env, import.meta.env, and automatic WebSocket protocol derivation (http -> ws, https -> wss).
 */

const getBackendUrl = (): string => {
    const raw =
        (typeof process !== "undefined" &&
            (process.env?.BACKEND_URL ||
                process.env?.VITE_BACKEND_URL ||
                process.env?.REACT_APP_BACKEND_URL)) ||
        (typeof import.meta !== "undefined" &&
            ((import.meta as any).env?.VITE_BACKEND_URL ||
                (import.meta as any).env?.BACKEND_URL)) ||
        "http://localhost:8000";

    return String(raw).replace(/\/+$/, "");
};

const getWebSocketUrl = (backendUrl: string): string => {
    const raw =
        (typeof process !== "undefined" &&
            (process.env?.WEBSOCKET_URL ||
                process.env?.VITE_WEBSOCKET_URL ||
                process.env?.REACT_APP_WEBSOCKET_URL)) ||
        (typeof import.meta !== "undefined" &&
            ((import.meta as any).env?.VITE_WEBSOCKET_URL ||
                (import.meta as any).env?.WEBSOCKET_URL));

    if (raw && String(raw).trim()) {
        return String(raw).trim().replace(/\/+$/, "");
    }

    // Automatically derive ws:// or wss:// from BACKEND_URL
    if (backendUrl.startsWith("https://")) {
        return backendUrl.replace(/^https:\/\//, "wss://");
    }
    if (backendUrl.startsWith("http://")) {
        return backendUrl.replace(/^http:\/\//, "ws://");
    }

    return "ws://localhost:8000";
};

export const BACKEND_URL = getBackendUrl();
export const WEBSOCKET_URL = getWebSocketUrl(BACKEND_URL);
