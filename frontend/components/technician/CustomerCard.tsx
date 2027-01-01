import { Clock, MapPin } from "lucide-react";
import { thaiDate, today, type JobDetail } from "@/components/jobs/types";
import { Card } from "@/components/ui/Card";

/** Who, where and when: the top of the job detail and edit pages. */
export function CustomerCard({ job, action, children }: { job: JobDetail; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Card className="space-y-2">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="text-lg font-bold">{job.customerName}</h2>
          <p className="flex items-start gap-2 text-sm text-muted"><MapPin size={16} className="mt-0.5 shrink-0" />{job.placeName ?? "-"}</p>
        </div>
        {action}
      </div>
      <p className="flex items-start gap-2 text-sm text-muted">
        <Clock size={16} className="mt-0.5 shrink-0" />
        <span>นัดหมาย: {job.scheduledDate === today() && "วันนี้ "}{thaiDate(job.scheduledDate)} ({job.timeSlot ?? "-"})</span>
      </p>
      {children}
    </Card>
  );
}
