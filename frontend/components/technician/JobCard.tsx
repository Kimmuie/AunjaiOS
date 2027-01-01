import { Banknote, Clock, MapPin } from "lucide-react";
import { baht, stateOf, states, summary, type Job } from "@/components/jobs/types";
import { Button } from "@/components/ui/Button";

/** One job on the technician's list. The left edge shows the status. */
export function JobCard({ job: j, onView }: { job: Job; onView: () => void }) {
  const state = states[stateOf(j)];
  const map = j.googleMapsUrl?.startsWith("http") ? j.googleMapsUrl : null;

  return (
    <article title={state.label} className={`flex flex-col rounded-xl border border-l-8 border-line bg-white p-4 ${state.edge}`}>
      <h2 className="text-lg font-bold">{j.customerName}</h2>
      <p className="flex items-start gap-2 text-sm text-muted"><MapPin size={16} className="mt-0.5 shrink-0" />{j.placeName ?? "-"}</p>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Clock size={16} className="shrink-0" />{j.timeSlot ?? "-"}</p>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted"><Banknote size={16} className="shrink-0" />{baht(j.totalAmount)}</p>

      <ul className="my-4 list-disc space-y-0.5 pl-5 text-sm font-semibold">
        {/* Deposits and discounts are not shown to technicians here. */}
        {summary({ ...j, adjustments: j.adjustments.filter((a) => a.adjType === "ExtraCharge") }).map((line, i) => <li key={i}>{line}</li>)}
      </ul>

      <div className="mt-auto grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={!map} onClick={() => window.open(map!, "_blank", "noopener,noreferrer")}>
          {map ? "Google Map" : "ไม่มีแผนที่"}
        </Button>
        <Button variant="primary" onClick={onView}>ดูรายละเอียด</Button>
      </div>
    </article>
  );
}