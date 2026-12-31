import { Card } from "@/components/ui/Card";
import { TableDictionary } from "lucide-react";

type Props = {
  title: string;
  headers: string[]; // the first column is text on the left, the rest are numbers on the right
  rows: { key: string; cells: React.ReactNode[] }[];
  footer?: React.ReactNode[];
};

/** A table with only a title: no search, filter or pages. */
export function TitledTable({ title, headers, rows, footer }: Props) {
  const cell = "px-6 py-3 text-right first:text-left";
  return (
    <Card className="overflow-hidden p-0">
      <h2 className="px-6 py-4 font-bold flex items-center gap-3 "><TableDictionary size={18}/>{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="bg-navy text-white">
            <tr>{headers.map((h) => <th key={h} className={cell}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                {row.cells.map((c, i) => <td key={headers[i]} className={cell}>{c}</td>)}
              </tr>
            ))}
          </tbody>
          {footer && (
            <tfoot className="border-t border-line bg-soft font-bold">
              <tr>{footer.map((c, i) => <td key={headers[i]} className={cell}>{c}</td>)}</tr>
            </tfoot>
          )}
        </table>
        {rows.length === 0 && <p className="p-6 text-center text-muted">ไม่พบรายการ</p>}
      </div>
    </Card>
  );
}
