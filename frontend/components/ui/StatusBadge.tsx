import { cn } from "@/lib/cn";
import { jobStatus, type JobStatus } from "@/lib/job-status";

export function StatusBadge({ status }: { status: JobStatus }) {
  const { label, badge } = jobStatus[status];
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", badge)}>{label}</span>;
}
