"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { formatINR, parseRupees, type EntitlementKind } from "@/domain";
import { useLive } from "@/lib/live";
import type { InstitutionReport } from "@/server/store";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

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

export function InstitutionApp() {
  const live = useLive<InstitutionReport>("/api/institution");
  const data = live.data;
  const { busy, run } = useRun(live.refresh);
  const [groupDrafts, setGroupDrafts] = useState<Record<string, GroupDraft>>({});
  const [memberDraft, setMemberDraft] = useState<MemberDraft>();
  const member = memberDraft ?? emptyMember(data?.groups[0]?.id ?? "staff");

  const saveGroup = async (groupId: string) => {
    const group = data?.groups.find((row) => row.id === groupId);
    const draft = groupDrafts[groupId] ?? (group ? groupDraftFrom(group) : undefined);
    if (!draft) return;
    const percentCovered = Number(draft.percentCovered);
    if (!Number.isInteger(percentCovered)) throw new Error("Percent covered must be a whole number from 0 to 100");
    let dailyCapPaise: number | null = null;
    if (draft.kind !== "none" && draft.dailyCap.trim()) {
      const parsed = parseRupees(draft.dailyCap);
      if (parsed === undefined) throw new Error("Daily cap must be in rupees, like 200 or 80.50");
      dailyCapPaise = parsed;
    }
    await send("PATCH", `/api/institution/groups/${groupId}`, {
      kind: draft.kind,
      percentCovered: draft.kind === "full" ? 100 : draft.kind === "none" ? 0 : percentCovered,
      dailyCapPaise,
    });
    setGroupDrafts((prev) => {
      const next = { ...prev };
      delete next[groupId];
      return next;
    });
  };

  return (
    <VStack gap={5}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <Text color="secondary">
        Demo campus report since midnight IST. GMV is food value, not DineLoop revenue. Subsidy is what the institution
        covers under the meal rules. Confirmed at counter is diner cash staff marked as received, not unpaid payables.
        Day totals stay read-only; owners and managers can pause a counter, edit a meal group, or add a member below.
      </Text>
      <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
        <VStack gap={1} className={styles.leadStat}>
          <Text type="supporting">Institution subsidy today</Text>
          <Text className={styles.leadValue}>{data ? formatINR(data.subsidyPaise) : "—"}</Text>
          <Text type="supporting">{data ? `${data.orders} orders` : "Loading"}</Text>
        </VStack>
        <VStack gap={1} className={styles.leadStat}>
          <Text type="supporting">Food value</Text>
          <Text className={styles.leadValue}>{data ? formatINR(data.gmvPaise) : "—"}</Text>
          <Text type="supporting">Confirmed at counter {data ? formatINR(data.dinerPaidPaise) : "—"}</Text>
        </VStack>
      </Grid>
      <VStack gap={2}>
        <Heading level={2}>Outlets</Heading>
        <List>
          {(data?.byOutlet ?? []).map((outlet) => (
            <ListItem
              key={outlet.outletId}
              label={outlet.name}
              description={`${outlet.orders} orders, ${formatINR(outlet.gmvPaise)}, subsidy ${formatINR(outlet.subsidyPaise)}${outlet.active ? "" : ", paused"}`}
              endContent={
                <Switch
                  label={outlet.active ? "Open" : "Paused"}
                  value={outlet.active}
                  isDisabled={busy}
                  onChange={(on) =>
                    void run(
                      () => send("PATCH", `/api/institution/outlets/${outlet.outletId}`, { active: on }),
                      on ? `${outlet.name} is open.` : `${outlet.name} is paused.`,
                    )
                  }
                />
              }
            />
          ))}
        </List>
      </VStack>
      <VStack gap={3}>
        <Heading level={2}>Meal rules</Heading>
        {(data?.groups ?? []).map((group) => {
          const draft = groupDrafts[group.id] ?? groupDraftFrom(group);
          return (
            <Card key={group.id} padding={4}>
              <VStack gap={3}>
                <Text weight="bold">{group.name}</Text>
                <Grid columns={{ minWidth: 160 }} gap={3}>
                  <Selector
                    label="Kind"
                    value={draft.kind}
                    onChange={(v) =>
                      v &&
                      setGroupDrafts((prev) => ({
                        ...prev,
                        [group.id]: {
                          ...draft,
                          kind: v as EntitlementKind,
                          percentCovered: v === "full" ? "100" : v === "none" ? "0" : draft.percentCovered,
                          dailyCap: v === "none" ? "" : draft.dailyCap,
                        },
                      }))
                    }
                    options={[
                      { value: "full", label: "Full subsidy" },
                      { value: "part", label: "Part subsidy" },
                      { value: "none", label: "Diner pays" },
                    ]}
                  />
                  <TextInput
                    label="Percent covered"
                    inputMode="numeric"
                    value={draft.percentCovered}
                    isDisabled={draft.kind !== "part"}
                    onChange={(v) =>
                      setGroupDrafts((prev) => ({
                        ...prev,
                        [group.id]: { ...draft, percentCovered: v.replace(/\D/g, "").slice(0, 3) },
                      }))
                    }
                  />
                  <TextInput
                    label="Daily cap (₹)"
                    inputMode="decimal"
                    value={draft.dailyCap}
                    isDisabled={draft.kind === "none"}
                    onChange={(v) =>
                      setGroupDrafts((prev) => ({
                        ...prev,
                        [group.id]: { ...draft, dailyCap: v },
                      }))
                    }
                  />
                </Grid>
                <HStack>
                  <Button
                    label="Save meal rule"
                    variant="secondary"
                    isDisabled={busy}
                    onClick={() => void run(() => saveGroup(group.id), `${group.name} saved.`)}
                  />
                </HStack>
              </VStack>
            </Card>
          );
        })}
      </VStack>
      <VStack gap={3}>
        <Heading level={2}>Members</Heading>
        <List>
          {(data?.members ?? []).map((row) => (
            <ListItem
              key={row.code}
              label={`${row.code}, ${row.name}${row.active ? "" : ", inactive"}`}
              description={row.group}
              endContent={
                <Button
                  label="Edit"
                  variant="ghost"
                  isDisabled={busy}
                  onClick={() =>
                    setMemberDraft({
                      employeeCode: row.code,
                      displayName: row.name,
                      groupId: row.groupId,
                      active: row.active,
                    })
                  }
                />
              }
            />
          ))}
        </List>
        <Card padding={4}>
          <VStack gap={3}>
            <Text weight="bold">{member.employeeCode ? "Update member" : "Add member"}</Text>
            <Grid columns={{ minWidth: 160 }} gap={3}>
              <TextInput
                label="Employee code"
                value={member.employeeCode}
                onChange={(v) => setMemberDraft({ ...member, employeeCode: v.toUpperCase().slice(0, 20) })}
              />
              <TextInput
                label="Name"
                value={member.displayName}
                onChange={(v) => setMemberDraft({ ...member, displayName: v.slice(0, 80) })}
              />
              <Selector
                label="Meal group"
                value={member.groupId}
                onChange={(v) => v && setMemberDraft({ ...member, groupId: v })}
                options={(data?.groups ?? []).map((group) => ({ value: group.id, label: group.name }))}
              />
            </Grid>
            <Switch
              label={member.active ? "Active" : "Inactive"}
              value={member.active}
              onChange={(on) => setMemberDraft({ ...member, active: on })}
            />
            <HStack gap={2} wrap="wrap">
              <Button
                label="Save member"
                isDisabled={busy}
                onClick={() =>
                  void run(async () => {
                    await send("POST", "/api/institution/members", {
                      employeeCode: member.employeeCode,
                      displayName: member.displayName,
                      groupId: member.groupId,
                      active: member.active,
                    });
                    setMemberDraft(undefined);
                  }, "Member saved.")
                }
              />
              <Button
                label="Clear"
                variant="secondary"
                isDisabled={busy}
                onClick={() => setMemberDraft(undefined)}
              />
            </HStack>
          </VStack>
        </Card>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Recent orders</Heading>
        {(data?.recent ?? []).length === 0 ? <Text color="secondary">No cafeteria orders yet today.</Text> : null}
        <List>
          {(data?.recent ?? []).map((order) => (
            <ListItem
              key={order.id}
              label={`${order.pickupToken}, ${order.outletName}`}
              description={`${order.memberCode}, subsidy ${formatINR(order.subsidyPaise)}, ${order.status}`}
            />
          ))}
        </List>
      </VStack>
      <HStack>
        <Text type="supporting">{data?.site.name}</Text>
      </HStack>
    </VStack>
  );
}
