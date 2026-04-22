import { useState, useEffect } from "react";
import { statsApi } from "@/services/api";
export function useStats(role) {
    const [stats, setStats] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        setIsLoading(true);
        setError(null);
        const fetcher = statsApi[role];
        fetcher()
            .then((data) => setStats(data))
            .catch((err) => {
            setError(err.response?.data?.message || "Failed to load stats");
        })
            .finally(() => setIsLoading(false));
    }, [role]);
    return { stats, isLoading, error };
}
