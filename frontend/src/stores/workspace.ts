import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Organization } from "../lib/workspace-api";

export const organizationThemes = ["forest", "clay", "slate"] as const;
export type OrganizationTheme = (typeof organizationThemes)[number];

interface WorkspaceState {
    organization: Organization | null;
    themes: Record<string, OrganizationTheme>;
    selectOrganization: (organization: Organization | null) => void;
    setTheme: (id: string, theme: OrganizationTheme) => void;
}

export const useWorkspace = create<WorkspaceState>()(
    persist(
        (set) => ({
            organization: null,
            themes: {},
            selectOrganization: (organization) => set({ organization }),
            setTheme: (id, theme) =>
                set((state) => ({ themes: { ...state.themes, [id]: theme } })),
        }),
        {
            name: "pairscope-organization-themes",
            partialize: (state) => ({ themes: state.themes }),
        },
    ),
);
