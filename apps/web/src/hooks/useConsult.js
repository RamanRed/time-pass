import { useState } from "react";
import { consultApi } from "@/services/api";
export function useConsult() {
    const [consult, setConsult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    async function createConsult(patientId, transcript) {
        setIsLoading(true);
        setError(null);
        try {
            const data = await consultApi.create({ patientId, transcript });
            setConsult(data);
            return data;
        }
        catch (err) {
            const msg = err.response?.data?.message || "Failed to create consult";
            setError(msg);
            throw new Error(msg);
        }
        finally {
            setIsLoading(false);
        }
    }
    async function updateConsult(id, data) {
        setIsLoading(true);
        setError(null);
        try {
            const updated = await consultApi.update(id, data);
            setConsult(updated);
            return updated;
        }
        catch (err) {
            const msg = err.response?.data?.message || "Failed to update consult";
            setError(msg);
            throw new Error(msg);
        }
        finally {
            setIsLoading(false);
        }
    }
    return { consult, isLoading, error, createConsult, updateConsult };
}
