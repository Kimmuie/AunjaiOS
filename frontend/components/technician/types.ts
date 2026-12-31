import type { Gear, Member } from "@/components/teams/types";

export type MyMember = { userId: string; name: string; phone: string; avatarUrl: string | null; memberRole: Member["memberRole"]; status: Member["status"]; isMe: boolean };
export type MyTeam = {
  id: string; teamName: string; vehicleUsed: string | null; isLead: boolean; stockUpdatedAt: string | null;
  members: MyMember[]; equipment: Gear[];
};
export type MyTeams = { ownerPhone: string | null; teams: MyTeam[] };
