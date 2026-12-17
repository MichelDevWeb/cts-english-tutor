import type { ReactNode } from "react";

/** Table in a card; scrolls sideways on small screens. Rows are plain <tr>/<td>. */
export function DataTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-card border border-b-4 border-line bg-white">
      <table className="w-full min-w-max text-left text-sm [&_td]:px-5 [&_td]:py-3 [&_th]:px-5 [&_th]:py-3">
        <thead className="border-b border-line text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
