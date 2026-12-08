import { create } from "zustand";
import { authApi, type User } from "../lib/api";

interface Session {
    user: User | null;
    loading: boolean;
    restore: () => Promise<void>;
    signIn: (user: User) => void;
    signOut: () => Promise<void>;
    clear: () => void;
}

export const useSession = create<Session>((set) => ({
    user: null,
    loading: true,
    async restore() {
        try {
            set({ user: await authApi.profile() });
        } catch {
            set({ user: null });
        } finally {
            set({ loading: false });
        }
    },
    signIn: (user) => set({ user }),
    async signOut() {
        await authApi.logout();
        set({ user: null });
    },
    clear: () => set({ user: null }),
}));
