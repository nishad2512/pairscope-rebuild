import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "../ui/button";
import type { SessionStatus, SessionType } from "../../lib/workspace-api";

export type SessionSort = "newest" | "oldest" | "scheduled" | "title";

export interface SessionFilterState {
    search: string;
    status: "ALL" | SessionStatus;
    type: "ALL" | SessionType;
    language: string;
    sort: SessionSort;
}

export const defaultSessionFilters: SessionFilterState = {
    search: "",
    status: "ALL",
    type: "ALL",
    language: "ALL",
    sort: "newest",
};

const statusOptions: Array<{ value: "ALL" | SessionStatus; label: string }> = [
    { value: "ALL", label: "All statuses" },
    { value: "LIVE", label: "Live" },
    { value: "SCHEDULED", label: "Scheduled" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "EXPIRED", label: "Expired" },
];

const typeOptions: Array<{ value: "ALL" | SessionType; label: string }> = [
    { value: "ALL", label: "All types" },
    { value: "COLLABORATION", label: "Collaboration" },
    { value: "INTERVIEW", label: "Interview" },
];

export function hasActiveSessionFilters(filters: SessionFilterState): boolean {
    return (
        filters.search.trim().length > 0 ||
        filters.status !== "ALL" ||
        filters.type !== "ALL" ||
        filters.language !== "ALL"
    );
}

export function SessionFilters({
    filters,
    languages,
    totalCount,
    filteredCount,
    onChange,
    onReset,
}: {
    filters: SessionFilterState;
    languages: string[];
    totalCount: number;
    filteredCount: number;
    onChange: (patch: Partial<SessionFilterState>) => void;
    onReset: () => void;
}) {
    const active = hasActiveSessionFilters(filters);

    return (
        <section className="filter-toolbar" aria-label="Filter sessions">
            <div className="filter-toolbar-row">
                <div className="search-input-wrap">
                    <Search
                        size={16}
                        className="search-input-icon"
                        aria-hidden="true"
                    />
                    <input
                        type="search"
                        value={filters.search}
                        onChange={(event) =>
                            onChange({ search: event.target.value })
                        }
                        placeholder="Search by title, description, or language…"
                        aria-label="Search sessions"
                    />
                    {filters.search && (
                        <button
                            type="button"
                            className="search-clear-btn"
                            aria-label="Clear search"
                            onClick={() => onChange({ search: "" })}
                        >
                            <X size={15} aria-hidden="true" />
                        </button>
                    )}
                </div>
                <div className="filter-selects">
                    <label className="filter-select">
                        <span className="sr-only">Filter by status</span>
                        <select
                            value={filters.status}
                            onChange={(event) =>
                                onChange({
                                    status: event.target
                                        .value as SessionFilterState["status"],
                                })
                            }
                        >
                            {statusOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="filter-select">
                        <span className="sr-only">Filter by session type</span>
                        <select
                            value={filters.type}
                            onChange={(event) =>
                                onChange({
                                    type: event.target
                                        .value as SessionFilterState["type"],
                                })
                            }
                        >
                            {typeOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    {languages.length > 0 && (
                        <label className="filter-select">
                            <span className="sr-only">Filter by language</span>
                            <select
                                value={filters.language}
                                onChange={(event) =>
                                    onChange({ language: event.target.value })
                                }
                            >
                                <option value="ALL">All languages</option>
                                {languages.map((language) => (
                                    <option key={language} value={language}>
                                        {language}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    <label className="filter-select">
                        <span className="sr-only">Sort sessions</span>
                        <select
                            value={filters.sort}
                            onChange={(event) =>
                                onChange({
                                    sort: event.target.value as SessionSort,
                                })
                            }
                        >
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="scheduled">Scheduled soonest</option>
                            <option value="title">Title (A–Z)</option>
                        </select>
                    </label>
                </div>
            </div>
            {(active || totalCount > 0) && (
                <div className="filter-toolbar-meta">
                    <span className="filter-count" role="status">
                        <SlidersHorizontal size={13} aria-hidden="true" />
                        {active
                            ? `${filteredCount} of ${totalCount} ${totalCount === 1 ? "session" : "sessions"} match`
                            : `${totalCount} ${totalCount === 1 ? "session" : "sessions"} in this workspace`}
                    </span>
                    {active && (
                        <Button
                            className="secondary filter-reset-btn"
                            onClick={onReset}
                        >
                            <X size={14} aria-hidden="true" />
                            Clear filters
                        </Button>
                    )}
                </div>
            )}
        </section>
    );
}
