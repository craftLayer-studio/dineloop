import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import type { AuditRow } from "@/server/store";
import { Bento, Panel } from "../ui/Panel";
import app from "../ui/app.module.css";
import { auditText } from "./audit-text";

const ZONE = "Asia/Kolkata";
const dayOf = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: ZONE });
const timeOf = (ms: number) => new Date(ms).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: ZONE });

function byDay(rows: AuditRow[]): { day: string; rows: AuditRow[] }[] {
  const days = [...new Set(rows.map((r) => dayOf(r.at)))];
  return days.map((day) => ({ day, rows: rows.filter((r) => dayOf(r.at) === day) }));
}

/** Who changed what, newest first, one tile per day. */
export function ActivityList({ rows, names, outlets }: { rows: AuditRow[]; names: Record<string, string>; outlets: Record<string, string> }) {
  const severalOutlets = Object.keys(outlets).length > 1;
  return (
    <Bento>
      {byDay(rows).map(({ day, rows: entries }) => (
        <Panel key={day} title={day}>
          <VStack as="ol" className={app.rows}>
            {entries.map((r) => (
              <VStack as="li" key={r.id} className={app.row}>
                <Text className={app.measure}>
                  <Text weight="semibold">{r.actor}</Text> {auditText(r, names)}
                  {severalOutlets && r.restaurantId && outlets[r.restaurantId] ? `, ${outlets[r.restaurantId]}` : ""}
                </Text>
                <Text color="secondary" className={app.num}>
                  {timeOf(r.at)}
                </Text>
              </VStack>
            ))}
          </VStack>
        </Panel>
      ))}
    </Bento>
  );
}
