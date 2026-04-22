import { useState, useEffect } from "react";
import { patientApi } from "@/services/api";
export function usePatient(id) {
    const [patient, setPatient] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!id) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        patientApi
            .getById(id)
            .then(setPatient)
            .catch((err) => {
            setError(err.response?.data?.message || "Failed to load patient");
        })
            .finally(() => setIsLoading(false));
    }, [id]);
    return { patient, isLoading, error };
}
