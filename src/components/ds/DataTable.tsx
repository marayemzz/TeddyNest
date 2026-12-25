import type { ReactNode } from "react";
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
  render: (row: T) => ReactNode;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
}) {
  return (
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
              <th key={c.key} className={styles.th} scope="col">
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
            rows.map((row) => (
              <tr key={rowKey(row)} className={styles.tr}>
                {columns.map((c) => (
                  <td key={c.key} className={styles.td} data-align={c.align ?? "start"}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
