import { useState, useEffect, useCallback } from "react";
import { patientApi } from "@/services/api";
export function usePatients(status) {
    const [patients, setPatients] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const fetch = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await patientApi.list(status);
            setPatients(data);
        }
        catch (err) {
            setError(err.response?.data?.message || "Failed to load patients");
        }
        finally {
            setIsLoading(false);
        }
    }, [status]);
    useEffect(() => {
        fetch();
    }, [fetch]);
    return { patients, isLoading, error, refetch: fetch };
}
