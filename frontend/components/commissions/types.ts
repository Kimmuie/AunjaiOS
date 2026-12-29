export type Share = { userId: string; name: string; pct: number; amount: number };
export type Crew = { userId: string; name: string }[];
export type CommissionJob = {
  jobId: string; jobNumber: string | null; customerName: string; placeName: string | null;
  items: { itemType: string; acType: string | null; btu: number | null; qty: number }[]; commission: number;
  crew: Crew; // who shares this job
};
export type TeamCardData = {
  teamId: string; teamName: string; approved: boolean; jobsTotal: number;
  extra: { amount: number; crew: Crew }; // the คอมฯ เพิ่มเติม row
  shares: Share[]; jobs: CommissionJob[];
};
export type ExpenseCardData = {
  approved: boolean; total: number;
  rows: { userId: string; userName: string; name: string; amount: number }[];
};
export type CommissionDay = { date: string; expenses: ExpenseCardData[]; teams: TeamCardData[] };