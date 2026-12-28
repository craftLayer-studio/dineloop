"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { AdjustmentsHorizontalIcon, BuildingLibraryIcon, ChartBarIcon, ClockIcon, QrCodeIcon, UserPlusIcon, UsersIcon } from "@heroicons/react/24/outline";
import { CAFETERIA_STATUS_LABELS, formatINR, parseRupees, type EntitlementKind } from "@/domain";
import { useLive } from "@/lib/live";
import type { InstitutionReport } from "@/server/store";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { Bento, Figure, Figures, Panel, TileSkeleton } from "./ui/Panel";
import { useRun } from "./ui/useRun";

async function send(method: string, url: string, body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Request failed");
  return json;
}

interface GroupDraft {
  kind: EntitlementKind;
  percentCovered: string;
  dailyCap: string;
}

interface MemberDraft {
  employeeCode: string;
  displayName: string;
  groupId: string;
  active: boolean;
}

const emptyMember = (groupId: string): MemberDraft => ({
  employeeCode: "",
  displayName: "",
  groupId,
  active: true,
});

const rupees = (paise: number) => (paise / 100).toFixed(paise % 100 === 0 ? 0 : 2);

function groupDraftFrom(group: InstitutionReport["groups"][number]): GroupDraft {
  return {
    kind: group.kind,
    percentCovered: String(group.percentCovered),
    dailyCap: group.dailyCapPaise === null ? "" : rupees(group.dailyCapPaise),
  };
}

type Run = ReturnType<typeof useRun>["run"];
type Group = InstitutionReport["groups"][number];

const RULE_OPTIONS = [
  { value: "full", label: "Full subsidy" },
  { value: "part", label: "Part subsidy" },
  { value: "none", label: "Diner pays" },
];

/** The draft as the API takes it. Throws a message for the person when a field is wrong. */
function groupPatch(draft: GroupDraft) {
  const percentCovered = Number(draft.percentCovered);
  if (!Number.isInteger(percentCovered)) throw new Error("Percent covered must be a whole number from 0 to 100");
  const capped = draft.kind !== "none" && draft.dailyCap.trim() !== "";
  const cap = capped ? parseRupees(draft.dailyCap) : null;
  if (cap === undefined) throw new Error("Daily cap must be in rupees, like 200 or 80.50");
  return { kind: draft.kind, percentCovered: draft.kind === "full" ? 100 : draft.kind === "none" ? 0 : percentCovered, dailyCapPaise: cap };
}

function MealRule({ group, busy, run }: { group: Group; busy: boolean; run: Run }) {
  const [edited, setEdited] = useState<GroupDraft>();
  const draft = edited ?? groupDraftFrom(group);
  const change = (patch: Partial<GroupDraft>) => setEdited({ ...draft, ...patch });
  const pickKind = (kind: EntitlementKind) =>
    change({
      kind,
      percentCovered: kind === "full" ? "100" : kind === "none" ? "0" : draft.percentCovered,
      dailyCap: kind === "none" ? "" : draft.dailyCap,
    });
  const save = async () => {
    const ok = await run(async () => send("PATCH", `/api/institution/groups/${group.id}`, groupPatch(draft)), `${group.name} saved.`);
    if (ok) setEdited(undefined);
  };
  return (
    <VStack as="li" className={service.card}>
      <Text color="inherit" type="large" weight="semibold">
        {group.name}
      </Text>
      <Grid columns={{ minWidth: 160 }} gap={3}>
        <Selector label="Who pays" value={draft.kind} onChange={(v) => v && pickKind(v as EntitlementKind)} options={RULE_OPTIONS} />
        <TextInput
          label="Percent covered"
          inputMode="numeric"
          value={draft.percentCovered}
          isDisabled={draft.kind !== "part"}
          onChange={(v) => change({ percentCovered: v.replace(/\D/g, "").slice(0, 3) })}
        />
        <TextInput
          label="Daily cap (₹)"
          inputMode="decimal"
          value={draft.dailyCap}
          isDisabled={draft.kind === "none"}
          onChange={(v) => change({ dailyCap: v })}
        />
      </Grid>
      <HStack>
        <Button
          label="Save meal rule"
          aria-label={`Save meal rule for ${group.name}`}
          variant="secondary"
          className={service.touch}
          isDisabled={busy || !edited}
          onClick={() => void save()}
        />
      </HStack>
    </VStack>
  );
}

function Counters({ data, busy, run }: { data: InstitutionReport; busy: boolean; run: Run }) {
  return (
    <Panel span={3} title="Counters" icon={QrCodeIcon}>
      <VStack as="ul" className={css.rows}>
        {data.byOutlet.map((outlet) => (
          <HStack as="li" key={outlet.outletId} className={css.row}>
            <VStack gap={0}>
              <Text color="inherit" weight="medium">
                {outlet.name}
              </Text>
              <Text type="supporting" color="inherit">
                {outlet.orders} orders, {formatINR(outlet.gmvPaise)}, subsidy {formatINR(outlet.subsidyPaise)}
              </Text>
            </VStack>
            <Switch
              label={outlet.active ? "Open" : "Paused"}
              aria-label={`${outlet.name} is ${outlet.active ? "open" : "paused"}`}
              value={outlet.active}
              isDisabled={busy}
              onChange={(on) =>
                void run(
                  () => send("PATCH", `/api/institution/outlets/${outlet.outletId}`, { active: on }),
                  on ? `${outlet.name} is open.` : `${outlet.name} is paused.`,
                )
              }
            />
          </HStack>
        ))}
      </VStack>
    </Panel>
  );
}

function Members({ data, busy, run }: { data: InstitutionReport; busy: boolean; run: Run }) {
  const [draft, setDraft] = useState<MemberDraft>();
  const member = draft ?? emptyMember(data.groups[0]?.id ?? "");
  const isKnown = data.members.some((m) => m.code === member.employeeCode);
  const save = async () => {
    const ok = await run(() => send("POST", "/api/institution/members", member), "Member saved.");
    if (ok) setDraft(undefined);
  };
  return (
    <>
      <Panel span={3} title="Members" icon={UsersIcon}>
        {data.members.length === 0 ? <Text color="inherit">No members yet.</Text> : null}
        <VStack as="ul" className={css.rows}>
          {data.members.map((m) => (
            <HStack as="li" key={m.code} className={css.row}>
              <VStack gap={0}>
                <Text color="inherit" weight="medium">
                  {m.name}
                  {m.active ? "" : ", inactive"}
                </Text>
                <Text type="supporting" color="inherit">
                  {m.code}, {m.group}
                </Text>
              </VStack>
              <Button
                label="Edit"
                aria-label={`Edit ${m.name}`}
                variant="ghost"
                className={service.touch}
                isDisabled={busy}
                onClick={() => setDraft({ employeeCode: m.code, displayName: m.name, groupId: m.groupId, active: m.active })}
              />
            </HStack>
          ))}
        </VStack>
      </Panel>
      <Panel span={3} title={isKnown ? "Update member" : "Add member"} icon={UserPlusIcon}>
        <VStack gap={4}>
          <TextInput
            label="Employee code"
            value={member.employeeCode}
            onChange={(v) => setDraft({ ...member, employeeCode: v.toUpperCase().slice(0, 20) })}
          />
          <TextInput label="Name" value={member.displayName} onChange={(v) => setDraft({ ...member, displayName: v.slice(0, 80) })} />
          <Selector
            label="Meal group"
            value={member.groupId}
            onChange={(v) => v && setDraft({ ...member, groupId: v })}
            options={data.groups.map((group) => ({ value: group.id, label: group.name }))}
          />
          <Switch label={member.active ? "Active" : "Inactive"} value={member.active} onChange={(on) => setDraft({ ...member, active: on })} />
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Button label="Save member" variant="primary" className={service.touch} isDisabled={busy} onClick={() => void save()} />
          {draft ? <Button label="Clear" variant="ghost" className={service.touch} isDisabled={busy} onClick={() => setDraft(undefined)} /> : null}
        </HStack>
      </Panel>
    </>
  );
}

/** Campus day: what was served, what the institution covers, and the rules behind it. */
export function InstitutionApp() {
  const live = useLive<InstitutionReport>("/api/institution");
  const { busy, run } = useRun(live.refresh);
  const data = live.data;
  if (!data) {
    return (
      <VStack gap={4}>
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        <TileSkeleton height={320} />
      </VStack>
    );
  }
  return (
    <VStack gap={4}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <Bento>
        <Panel tone="ink" span={2} title="Institution pays today" icon={BuildingLibraryIcon}>
          <p className={css.figure}>{formatINR(data.subsidyPaise)}</p>
          <Text className={css.soft}>Subsidy under the meal rules below.</Text>
        </Panel>
        <Panel span={4} title="Served today" icon={ChartBarIcon}>
          <Figures>
            <Figure value={String(data.orders)} label={data.orders === 1 ? "order" : "orders"} />
            <Figure value={formatINR(data.gmvPaise)} label="food value" />
            <Figure value={formatINR(data.dinerPaidPaise)} label="received at the counter" note="Only what staff marked as received" />
          </Figures>
          <Text type="supporting" color="inherit" className={css.measure}>
            Food value is what was ordered at menu prices. It is not what DineLoop earns.
          </Text>
        </Panel>
        <Counters data={data} busy={busy} run={run} />
        <Panel span={3} title="Latest orders" icon={ClockIcon}>
          {data.recent.length === 0 ? <Text color="inherit">No orders yet today.</Text> : null}
          <VStack as="ul" className={css.rows}>
            {data.recent.map((order) => (
              <HStack as="li" key={order.id} className={css.row}>
                <VStack gap={0}>
                  <Text color="inherit" weight="semibold">
                    {order.pickupToken}
                  </Text>
                  <Text type="supporting" color="inherit">
                    {order.outletName}, {order.memberCode}, {CAFETERIA_STATUS_LABELS[order.status].toLowerCase()}
                  </Text>
                </VStack>
                <Text color="inherit">
                  {formatINR(order.subsidyPaise)} covered
                </Text>
              </HStack>
            ))}
          </VStack>
        </Panel>
        <Panel title="Meal rules" icon={AdjustmentsHorizontalIcon}>
          <VStack as="ul" className={service.cards}>
            {data.groups.map((group) => (
              <MealRule key={group.id} group={group} busy={busy} run={run} />
            ))}
          </VStack>
        </Panel>
        <Members data={data} busy={busy} run={run} />
      </Bento>
    </VStack>
  );
}
