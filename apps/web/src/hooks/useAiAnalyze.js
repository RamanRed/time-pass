import { useState } from "react";
import { aiApi } from "@/services/api";
export function useAiAnalyze() {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState(null);
    async function analyze(data) {
        setIsAnalyzing(true);
        setError(null);
        try {
            const result = await aiApi.analyze(data);
            return result;
        }
        catch (err) {
            const msg = err.response?.data?.message || "AI analysis failed";
            setError(msg);
            throw new Error(msg);
        }
        finally {
            setIsAnalyzing(false);
        }
    }
    return { analyze, isAnalyzing, error };
}
