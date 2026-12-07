import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Card } from "./card";

export type TableColumn<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  /** يُستخدم كعنوان البطاقة على الجوال. */
  primary?: boolean;
  /** يُخفى من بطاقات الجوال (مثل المعرّفات الطويلة). */
  hideOnCard?: boolean;
  className?: string;
};

type ResponsiveTableProps<T> = {
  columns: TableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  caption?: string;
  emptyState?: ReactNode;
};

export function ResponsiveTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  emptyState,
}: ResponsiveTableProps<T>) {
  if (rows.length === 0) {
    return (
      <p className="rounded-az-md border border-dashed border-az-line bg-az-subtle px-4 py-8 text-center text-xs text-az-muted">
        {emptyState ?? "لا توجد بيانات."}
      </p>
    );
  }

  const primary = columns.find((column) => column.primary) ?? columns[0];
  const secondary = columns.filter(
    (column) => column !== primary && !column.hideOnCard,
  );

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-[13px]">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="border-b border-az-line">
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className={cn(
                    "px-3 py-2 text-start text-[11px] font-semibold text-az-muted",
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="border-b border-az-line transition-colors last:border-0 hover:bg-az-subtle"
              >
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={cn("px-3 py-2 text-az-ink", column.className)}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-1.5 md:hidden">
        {rows.map((row) => (
          <li key={getRowKey(row)}>
            <Card className="p-3.5">
              <div className="text-sm font-bold text-az-ink">
                {primary.cell(row)}
              </div>
              {secondary.length > 0 ? (
                <dl className="mt-2 grid gap-1.5">
                  {secondary.map((column) => (
                    <div
                      key={column.header}
                      className="flex items-start justify-between gap-3 text-[11px]"
                    >
                      <dt className="shrink-0 text-az-muted">{column.header}</dt>
                      <dd className="text-end font-medium text-az-ink">
                        {column.cell(row)}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
