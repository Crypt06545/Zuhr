import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PaginationBarProps {
  page: number;
  count: number; // rows on this page
  total?: number; // optional total, shown only if the backend sends it
  limit: number;
  pageSizes?: number[];
  onLimitChange: (limit: number) => void;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export const PaginationBar = ({
  page,
  count,
  total,
  limit,
  pageSizes = [10, 20, 50],
  onLimitChange,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: PaginationBarProps) => {
  const start = (page - 1) * limit + 1;
  const summary =
    count === 0
      ? "No results"
      : total !== undefined
        ? `${start}–${start + count - 1} of ${total}`
        : `Page ${page} · ${count} items`;

  return (
    <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
      {/* Summary — mobile-এ center, sm+ এ left */}
      <p className="text-center text-sm text-muted-foreground sm:text-left">
        {summary}
      </p>

      {/* Controls */}
      <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-4">
        {/* Rows per page */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span className="text-xs text-muted-foreground sm:text-sm">Rows</span>
          <Select
            value={String(limit)}
            onValueChange={(value) => value && onLimitChange(Number(value))}
          >
            <SelectTrigger
              className="h-8 w-[62px] sm:w-[72px]"
              aria-label="Rows per page"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizes.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Prev / Page / Next */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Previous page"
            className="h-8 px-2 sm:px-3"
          >
            <ChevronLeft className="h-4 w-4 sm:mr-1" />
            <span className="hidden whitespace-nowrap sm:inline">Previous</span>
          </Button>

          <span
            className="min-w-7 text-center text-sm font-medium sm:min-w-12"
            aria-live="polite"
          >
            <span className="sm:hidden">{page}</span>
            <span className="hidden whitespace-nowrap sm:inline">
              Page {page}
            </span>
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Next page"
            className="h-8 px-2 sm:px-3"
          >
            <span className="hidden whitespace-nowrap sm:inline">Next</span>
            <ChevronRight className="h-4 w-4 sm:ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
};
