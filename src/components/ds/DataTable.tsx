"use client";

import { t } from "@/lib/i18n";

import { ArrowLeft2, ArrowRight2 } from "iconsax-react";
import { useState, type ReactNode } from "react";
import { ar } from "@/lib/format";
import { Button } from "./Button";
import styles from "./DataTable.module.css";

/**
 * Figma: 07 Header-Tile (166:17544) + Table cell (166:17553).
 * Header: Accent-800, 56px, AR/labelMedium soft-white. Rows: 56px, alternating grey-50 / grey-100.
 */
export type Column<T> = {
  key: string;
  header: string;
  width?: number | string;
  align?: "start" | "center";
  /** Let long text wrap onto more lines instead of being cut with "…". */
  wrap?: boolean;
  /** Stays in view while the table scrolls sideways. Defaults to on for the child / name column. */
  sticky?: boolean;
  render: (row: T) => ReactNode;
};

const isSticky = <T,>(c: Column<T>) => c.sticky ?? (c.key === "name" || c.key === "child");

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty,
  pageSize = 10,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
  /** Rows per page; the pager shows only when there are more rows than this. */
  pageSize?: number;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const shown = rows.length > pageSize ? rows.slice(current * pageSize, (current + 1) * pageSize) : rows;
  return (
    <div className={styles.frame}>
      <div className={styles.wrap}>
        <table className={styles.table}>
          <colgroup>
            {columns.map((c) => (
              <col key={c.key} style={c.width ? { width: c.width } : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={styles.th} scope="col" data-sticky={isSticky(c) || undefined}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && empty ? (
              <tr>
                <td className={styles.emptyCell} colSpan={columns.length}>
                  {empty}
                </td>
              </tr>
            ) : (
              shown.map((row) => (
                <tr key={rowKey(row)} className={styles.tr}>
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={styles.td}
                      data-align={c.align ?? "start"}
                      data-wrap={c.wrap || undefined}
                      data-sticky={isSticky(c) || undefined}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {rows.length > pageSize && (
        <Pager page={current} pages={pages} total={rows.length} pageSize={pageSize} onPage={setPage} />
      )}
    </div>
  );
}

/**
 * Pager under a table, built from Secondary icon-only buttons (2003:8094) and page buttons
 * (Secondary = current page, Tertiary = others). "Showing 1–10 of 24" in AR/bodySmall.
 */
function Pager({
  page,
  pages,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
}) {
  const from = page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  // Up to 5 page numbers around the current one.
  const start = Math.max(0, Math.min(page - 2, pages - 5));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return (
    <nav className={styles.pager} aria-label={t("الصفحات")}>
      <span className={styles.pagerText}>{t("عرض {0}–{1} من {2}", ar(from), ar(to), ar(total))}</span>
      <div className={styles.pagerButtons}>
        <Button
          variant="secondary"
          iconOnly
          size="medium"
          aria-label={t("الصفحة السابقة")}
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
          icon={<ArrowRight2 variant="Linear" color="currentColor" className="dirIcon" />}
        />
        {nums.map((n) => (
          <Button
            key={n}
            variant={n === page ? "secondary" : "tertiary"}
            size="medium"
            className={styles.pageBtn}
            aria-current={n === page ? "page" : undefined}
            onClick={() => onPage(n)}
          >
            {ar(n + 1)}
          </Button>
        ))}
        <Button
          variant="secondary"
          iconOnly
          size="medium"
          aria-label={t("الصفحة التالية")}
          disabled={page >= pages - 1}
          onClick={() => onPage(page + 1)}
          icon={<ArrowLeft2 variant="Linear" color="currentColor" className="dirIcon" />}
        />
      </div>
    </nav>
  );
}
