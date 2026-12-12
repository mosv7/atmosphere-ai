"use client";
import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Button } from "./ui/button";
export function DataTable({
  headers,
  rows,
  pageSize = 24,
  scrollRows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
  pageSize?: number;
  scrollRows?: number;
}) {
  const [page, setPage] = useState(0);
  const scroll = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(0);
  const step = scrollRows ?? pageSize;
  const lastStart = Math.max(0, rows.length - step);
  function advance(direction: number) {
    const el = scroll.current;
    const rowHeight = el
      ?.querySelector("tbody tr")
      ?.getBoundingClientRect().height;
    if (!el || !rowHeight) return;
    const start =
      direction > 0
        ? Math.min(lastStart, (Math.floor(first / step) + 1) * step)
        : Math.max(0, (Math.ceil(first / step) - 1) * step);
    el.scrollTo({
      top: start * rowHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const max = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const safe = Math.min(page, max);
  return (
    <>
      <div
        ref={scroll}
        className={scrollRows ? "table-scroll scrolling-hours" : "table-scroll"}
        tabIndex={scrollRows ? 0 : undefined}
        aria-label={scrollRows ? "Hourly predictions" : undefined}
        role={scrollRows ? "region" : undefined}
        style={
          scrollRows
            ? { maxHeight: `calc(var(--row-height) * ${scrollRows + 1})` }
            : undefined
        }
        onScroll={
          scrollRows
            ? (e) => {
                const el = e.currentTarget;
                const height = el
                  .querySelector("tbody tr")
                  ?.getBoundingClientRect().height;
                if (height)
                  setFirst(
                    Math.min(
                      lastStart,
                      Math.max(0, Math.round(el.scrollTop / height)),
                    ),
                  );
              }
            : undefined
        }
      >
        <table>
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header} scope="col">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(scrollRows
              ? rows
              : rows.slice(safe * pageSize, (safe + 1) * pageSize)
            ).map((row, index) => (
              <tr key={index}>
                {row.map((cell, col) => (
                  <td key={col}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="empty-inline">No records match these filters.</div>
        )}
      </div>
      {scrollRows && rows.length > scrollRows ? (
        <div className="table-pagination">
          <span>
            {first + 1}–{Math.min(first + step, rows.length)} of {rows.length}{" "}
            hours
          </span>
          <div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous hours"
              disabled={first === 0}
              onClick={() => advance(-1)}
            >
              <ChevronUp size={18} />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next hours"
              disabled={first >= lastStart}
              onClick={() => advance(1)}
            >
              <ChevronDown size={18} />
            </Button>
          </div>
        </div>
      ) : (
        !scrollRows &&
        max > 0 && (
          <div className="table-pagination">
            <span>
              {rows.length
                ? `${safe * pageSize + 1}–${Math.min(rows.length, (safe + 1) * pageSize)} of ${rows.length} records`
                : "0 records"}
            </span>
            <div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous page"
                disabled={safe === 0}
                onClick={() => setPage(safe - 1)}
              >
                <ChevronLeft size={15} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next page"
                disabled={safe === max}
                onClick={() => setPage(safe + 1)}
              >
                <ChevronRight size={15} />
              </Button>
            </div>
          </div>
        )
      )}
    </>
  );
}
