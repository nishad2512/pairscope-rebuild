import { currentUserId } from "../lib/api";
import { organizationThemes, useWorkspace } from "../stores/workspace";

export function OrganizationSettings() {
    const { organization, themes, setTheme } = useWorkspace();
    if (!organization || organization.ownerId !== currentUserId()) {
        return (
            <div className="dashboard-content">
                <h1>Organization settings</h1>
                <p>These settings are available to the organization owner.</p>
            </div>
        );
    }
    return (
        <div className="dashboard-content">
            <h1>Organization settings</h1>
            <p className="subtitle">
                Choose how {organization.name} looks in this browser.
            </p>
            <div className="resource-grid">
                {organizationThemes.map((theme) => (
                    <button
                        key={theme}
                        data-theme={theme}
                        className="resource-card theme-option"
                        aria-pressed={
                            (themes[organization.id] ?? "forest") === theme
                        }
                        onClick={() => setTheme(organization.id, theme)}
                    >
                        <span className="theme-swatch" />
                        <strong>{theme}</strong>
                    </button>
                ))}
            </div>
        </div>
    );
}
