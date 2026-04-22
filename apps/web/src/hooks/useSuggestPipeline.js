import { useState } from "react";
import { aiApi } from "@/services/api";
export function useSuggestPipeline() {
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [suggestResult, setSuggestResult] = useState(null);
    const [suggestError, setSuggestError] = useState(null);
    async function suggestDiseases(symptoms) {
        setIsSuggesting(true);
        setSuggestError(null);
        try {
            const result = await aiApi.suggest(symptoms);
            setSuggestResult(result);
            return result;
        }
        catch (err) {
            const msg = err.response?.data?.message || "Disease suggestion failed";
            setSuggestError(msg);
            throw new Error(msg);
        }
        finally {
            setIsSuggesting(false);
        }
    }
    async function confirmDiseases(sessionId, selectedIcdCodes, patientInfo, vitals) {
        setIsConfirming(true);
        setSuggestError(null);
        try {
            const result = await aiApi.suggestConfirm({
                session_id: sessionId,
                selected_icd_codes: selectedIcdCodes,
                patient_info: patientInfo,
                vitals,
            });
            return result;
        }
        catch (err) {
            const msg = err.response?.data?.message || "Confirmation failed";
            setSuggestError(msg);
            throw new Error(msg);
        }
        finally {
            setIsConfirming(false);
        }
    }
    return {
        suggestDiseases,
        confirmDiseases,
        isSuggesting,
        isConfirming,
        suggestResult,
        suggestError,
    };
}
