"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { EnvelopeIcon, UserPlusIcon, UsersIcon } from "@heroicons/react/24/outline";
import { canAssignRole, ROLE_LABELS, ROLE_SUMMARIES, type StaffRole } from "@/domain";
import type { TeamView } from "@/server/store";
import { Bento, Panel } from "../ui/Panel";
import app from "../ui/app.module.css";
import { useRun } from "../ui/useRun";
import { AccessFields, type Access } from "./AccessFields";
import css from "./business.module.css";
import { InviteForm } from "./InviteForm";
import { send } from "./send";

type Member = TeamView["members"][number];

const day = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export function TeamApp({
  team,
  outlets,
  me,
  actorRole,
  invitationDays,
  isReadOnly,
}: {
  team: TeamView;
  outlets: { id: string; name: string }[];
  /** Member id of the person looking at the page. */
  me: string;
  actorRole: StaffRole;
  invitationDays: number;
  isReadOnly: boolean;
}) {
  const router = useRouter();
  const refresh = () => router.refresh();
  const { busy, run } = useRun(refresh);
  const [editing, setEditing] = useState<{ member: Member; access: Access }>();
  const [removing, setRemoving] = useState<Member>();
  const where = (restaurantId?: string) => (restaurantId ? (outlets.find((o) => o.id === restaurantId)?.name ?? "One outlet") : "Every outlet");

  return (
    <Bento>
      <Panel title={`${team.members.length} ${team.members.length === 1 ? "person" : "people"}`} icon={UsersIcon} span={isReadOnly ? 6 : 4}>
        <VStack as="ul" className={app.rows}>
          {team.members.map((m) => (
            <VStack as="li" key={m.id} className={css.person}>
              <VStack gap={0} className={css.personText}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text weight="semibold">{m.name}</Text>
                  <Badge label={ROLE_LABELS[m.role]} variant="neutral" />
                  {m.id === me ? <Text type="supporting">You</Text> : null}
                </HStack>
                {m.email ? <Text color="secondary">{m.email}</Text> : null}
                <Text type="supporting">
                  {ROLE_SUMMARIES[m.role]} {where(m.restaurantId)}.
                </Text>
              </VStack>
              {!isReadOnly && canAssignRole(actorRole, m.role) ? (
                <HStack gap={1}>
                  <Button
                    label="Change access"
                    aria-label={`Change access of ${m.name}`}
                    variant="secondary"
                    isDisabled={busy}
                    onClick={() => setEditing({ member: m, access: { role: m.role, outletId: m.restaurantId ?? "" } })}
                  />
                  <Button label={m.id === me ? "Leave" : "Remove"} aria-label={m.id === me ? "Leave this team" : `Remove ${m.name}`} variant="ghost" isDisabled={busy} onClick={() => setRemoving(m)} />
                </HStack>
              ) : null}
            </VStack>
          ))}
        </VStack>
      </Panel>

      {isReadOnly ? null : (
        <Panel title="Invite someone" icon={UserPlusIcon} tone="butter" span={2}>
          <InviteForm actorRole={actorRole} outlets={outlets} days={invitationDays} onCreated={refresh} />
        </Panel>
      )}

      {isReadOnly || team.invitations.length === 0 ? null : (
        <Panel title="Waiting to join" icon={EnvelopeIcon} span={6}>
          <VStack as="ul" className={app.rows}>
            {team.invitations.map((i) => (
              <VStack as="li" key={i.id} className={css.person}>
                <VStack gap={0} className={css.personText}>
                  <Text weight="semibold">{i.email}</Text>
                  <Text color="secondary">
                    {ROLE_LABELS[i.role]}. {where(i.restaurantId)}. The link works until {day(i.expiresAt)}.
                  </Text>
                </VStack>
                <Button
                  label="Cancel invitation"
                  aria-label={`Cancel invitation of ${i.email}`}
                  variant="secondary"
                  isDisabled={busy}
                  onClick={() => void run(() => send("DELETE", `/api/owner/team/invitations/${i.id}`), "Invitation cancelled. Its link no longer works.")}
                />
              </VStack>
            ))}
          </VStack>
        </Panel>
      )}

      <Dialog isOpen={editing !== undefined} onOpenChange={(open) => !open && setEditing(undefined)} purpose="form">
        <DialogHeader title={`Access of ${editing?.member.name ?? "this person"}`} onOpenChange={(open) => !open && setEditing(undefined)} />
        {editing ? (
          <VStack
            as="form"
            gap={4}
            padding={4}
            onSubmit={(e) => {
              e.preventDefault();
              const { member, access } = editing;
              void run(
                () => send("PATCH", `/api/owner/team/members/${member.id}`, { role: access.role, restaurantId: access.outletId || undefined }),
                `${member.name} is now ${ROLE_LABELS[access.role].toLowerCase()}. It applies from their next tap.`,
              ).then((ok) => ok && setEditing(undefined));
            }}
          >
            <AccessFields access={editing.access} actorRole={actorRole} outlets={outlets} onChange={(access) => setEditing({ ...editing, access })} />
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={() => setEditing(undefined)} />
              <Button type="submit" label="Save access" variant="primary" isLoading={busy} />
            </HStack>
          </VStack>
        ) : null}
      </Dialog>

      <AlertDialog
        isOpen={removing !== undefined}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={removing?.id === me ? "Leave this team?" : `Remove ${removing?.name ?? "this person"}?`}
        description={
          removing?.id === me
            ? "You lose access straight away. Someone else has to invite you back."
            : "They lose access straight away, also where they are signed in now. Their past work stays in the activity log."
        }
        actionLabel={removing?.id === me ? "Leave team" : "Remove"}
        isActionLoading={busy}
        onAction={async () => {
          const member = removing;
          if (!member) return;
          const ok = await run(() => send("DELETE", `/api/owner/team/members/${member.id}`), member.id === me ? "You left the team." : `${member.name} was removed.`);
          if (!ok) return;
          setRemoving(undefined);
          if (member.id === me) router.push("/app");
        }}
      />
    </Bento>
  );
}
