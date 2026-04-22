import { useState } from "react";
import { authApi, uploadApi } from "@/services/api";
import { useAuthStore } from "@/store";
export function useUpdateProfile() {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const setAuth = useAuthStore((s) => s.setAuth);
    const token = useAuthStore((s) => s.token);
    const updateProfile = async (data) => {
        setSaving(true);
        setError(null);
        try {
            const user = await authApi.updateProfile(data);
            if (token)
                setAuth(user, token);
            return user;
        }
        catch (e) {
            setError(e.response?.data?.message || "Failed to update profile");
            return null;
        }
        finally {
            setSaving(false);
        }
    };
    const uploadPhoto = async (file) => {
        setSaving(true);
        setError(null);
        try {
            const url = await uploadApi.image(file);
            const user = await authApi.updateProfile({ photoUrl: url });
            if (token)
                setAuth(user, token);
            return url;
        }
        catch (e) {
            setError(e.response?.data?.message || "Failed to upload photo");
            return null;
        }
        finally {
            setSaving(false);
        }
    };
    return { updateProfile, uploadPhoto, saving, error };
}
