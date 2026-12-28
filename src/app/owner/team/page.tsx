import type { Metadata } from "next";
import { ReadOnlyDemo } from "@/components/business/ReadOnlyDemo";
import { TeamApp } from "@/components/business/TeamApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { businessView, INVITATION_DAYS, listStaff, teamView, type TeamView } from "@/server/store";

export const metadata: Metadata = { title: "Team" };
export const dynamic = "force-dynamic";

/** The demo's staff sign in without accounts, so they come from their own table. */
async function demoTeam(restaurantId: string): Promise<TeamView> {
  const staff = await listStaff(restaurantId);
  return { members: staff.map((s) => ({ id: s.id, name: s.name, email: "", role: s.role, restaurantId: undefined })), invitations: [] };
}

export default async function TeamPage() {
  const { staff, shell } = await staffPage("staff:manage", "/owner/team");
  const [team, business] = await Promise.all([
    shell.isDemo ? demoTeam(staff.restaurantId) : teamView(staff.organizationId),
    businessView(staff.organizationId),
  ]);
  return (
    <StaffShell {...shell} title="Team" description="Each person has their own sign-in and sees only the screens of their role.">
      {shell.isDemo ? <ReadOnlyDemo what="the team" /> : null}
      <TeamApp
        team={team}
        outlets={business.outlets.map((o) => ({ id: o.id, name: o.name }))}
        me={staff.id}
        actorRole={staff.role}
        invitationDays={INVITATION_DAYS}
        isReadOnly={shell.isDemo}
      />
    </StaffShell>
  );
}
