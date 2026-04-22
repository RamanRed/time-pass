import { useState, useEffect } from "react";
import { consultApi } from "@/services/api";
export function useDoctorHistory() {
    const [consults, setConsults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        consultApi
            .listByDoctor()
            .then(setConsults)
            .catch((e) => setError(e.response?.data?.message || "Failed to load history"))
            .finally(() => setLoading(false));
    }, []);
    return { consults, loading, error };
}
