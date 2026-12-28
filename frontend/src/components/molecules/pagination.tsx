import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/button";

export function Pagination({
    page,
    pageSize,
    totalItems,
    onPageChange,
    itemLabel = "items",
    disabled = false,
}: {
    page: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (nextPage: number) => void;
    itemLabel?: string;
    disabled?: boolean;
}) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const start = totalItems ? (currentPage - 1) * pageSize + 1 : 0;
    const end = Math.min(currentPage * pageSize, totalItems);

    const pages: number[] = [];
    for (let index = 1; index <= totalPages; index += 1) {
        if (
            index === 1 ||
            index === totalPages ||
            Math.abs(index - currentPage) <= 1
        ) {
            pages.push(index);
        }
    }

    return (
        <nav className="pagination-bar" aria-label="Pagination">
            <span className="pagination-summary" role="status">
                {totalItems
                    ? `Showing ${start}–${end} of ${totalItems} ${itemLabel}`
                    : `No ${itemLabel} to show`}
            </span>
            <div className="pagination-controls">
                <Button
                    className="secondary pagination-btn"
                    disabled={disabled || currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                >
                    <ChevronLeft size={16} aria-hidden="true" />
                    Previous
                </Button>
                {totalPages > 1 && (
                    <div className="pagination-pages">
                        {pages.map((pageNumber, idx) => {
                            const prev = pages[idx - 1];
                            return (
                                <span key={pageNumber} className="pagination-group">
                                    {prev !== undefined &&
                                        pageNumber - prev > 1 && (
                                            <span
                                                className="pagination-ellipsis"
                                                aria-hidden="true"
                                            >
                                                …
                                            </span>
                                        )}
                                    <button
                                        type="button"
                                        className="pagination-page"
                                        disabled={disabled}
                                        aria-current={
                                            pageNumber === currentPage
                                                ? "page"
                                                : undefined
                                        }
                                        onClick={() => onPageChange(pageNumber)}
                                    >
                                        {pageNumber}
                                    </button>
                                </span>
                            );
                        })}
                    </div>
                )}
                <Button
                    className="secondary pagination-btn"
                    disabled={disabled || currentPage >= totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                >
                    Next
                    <ChevronRight size={16} aria-hidden="true" />
                </Button>
            </div>
        </nav>
    );
}
