import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface GuestGrant {
    sessionId: string;
    accessToken: string;
}

interface GuestSessionState {
    grant: GuestGrant | null;
    setGrant: (grant: GuestGrant | null) => void;
}

export const useGuestSession = create<GuestSessionState>()(
    persist(
        (set) => ({
            grant: null,
            setGrant: (grant) => set({ grant }),
        }),
        {
            name: "pairscope:guest",
            storage: createJSONStorage(() => sessionStorage),
            partialize: ({ grant }) => ({ grant }),
        },
    ),
);
