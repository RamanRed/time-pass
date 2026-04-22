import { create } from "zustand";
export const useAuthStore = create((set) => ({
    user: null,
    token: localStorage.getItem("token"),
    isLoading: true,
    setAuth: (user, token) => {
        localStorage.setItem("token", token);
        set({ user, token, isLoading: false });
    },
    clearAuth: () => {
        localStorage.removeItem("token");
        set({ user: null, token: null, isLoading: false });
    },
    setLoading: (isLoading) => set({ isLoading }),
}));
