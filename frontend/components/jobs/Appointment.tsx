import { countdown, daysUntil, itemTypes, thaiDate, type Job } from "./types";

const heading = "text-xs font-bold text-muted";

/** The นัดหมาย cell. Warranty and next service date appear only once the job is completed. */
export function Appointment({ job, showDate }: { job: Job; showDate: boolean }) {
  const completed = job.status === "Completed" && job.draftStatus === "Finalized";
  const time = job.timeSlot ?? "ไม่กำหนดเวลา";
  const due = job.nextServiceDate; // empty once a newer booking replaces it

  return (
    <dl className="min-w-48 space-y-1 text-left font-normal">
      <div>
        <dt className={heading}>ทีมช่าง</dt>
        <dd><span className="inline-block rounded bg-soft px-3 py-0.5 text-xs font-semibold">{job.teamName ?? "-"}</span></dd>
      </div>
      <div>
        <dt className={heading}>เวลาเข้าบริการ</dt>
        <dd>{showDate ? `${thaiDate(job.scheduledDate)} (${time})` : time}</dd>
      </div>
      {completed && !!job.warranties?.length && (
        <div>
          <dt className={heading}>ช่วงเวลาประกัน</dt>
          {job.warranties.map((w) => w.until && (
            <dd key={w.itemType} className={daysUntil(w.until) < 0 ? "text-red-text" : ""}>
              {itemTypes[w.itemType]}: {thaiDate(w.until)}
            </dd>
          ))}
        </div>
      )}
      {completed && due && (
        <div>
          <dt className={heading}>กำหนดการอีกครั้ง</dt>
          <dd className={daysUntil(due) <= 0 ? " text-red-text" : ""}>{thaiDate(due)} ({countdown(due)})</dd>
        </div>
      )}
    </dl>
  );
}