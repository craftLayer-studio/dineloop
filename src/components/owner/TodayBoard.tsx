"use client";

import { Text } from "@astryxdesign/core/Text";
import { BanknotesIcon, ClipboardDocumentListIcon, GiftTopIcon, ReceiptPercentIcon, StarIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import type { ComponentType, SVGProps } from "react";
import { can, formatINR, type OrderBoard, type StaffRole, type TableState } from "@/domain";
import type { DayTakings, GrowthSummary, OwnerView } from "@/server/store";
import { demoDishPhoto } from "../service/dishes";
import app from "../ui/app.module.css";
import { ArcGauge, Dial } from "../ui/Dials";
import { ArrowLink, IconDisc, Panel } from "../ui/Panel";
import { WeekBars } from "../ui/WeekBars";
import css from "./today.module.css";

export type Dashboard = OwnerView & { growth: GrowthSummary; week: DayTakings[] };

const RUNNERS_UP = 3;

/** The dish that sold most today, as large as the plate itself. An outlet without photos gets its name instead. */
function TopDish({ data }: { data: Dashboard }) {
  const [top, ...others] = data.summary.topItems;
  const photoOf = (name: string, size: "small" | "large") => (data.restaurant.isDemo ? demoDishPhoto(name, size) : undefined);
  const photo = top && photoOf(top.name, "large");
  return (
    <section className={css.dish} aria-labelledby="top-dish">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className={css.dishPhoto} fetchPriority="high" />
      ) : null}
      <div className={css.dishHead}>
        <span className={css.chip}>Top dish today</span>
        <h2 id="top-dish" className={css.dishName}>
          {top ? top.name : "No orders yet"}
        </h2>
        <p className={css.dishSold}>{top ? `${top.qty} sold since midnight` : "The dish that sells most shows here."}</p>
      </div>
      {others.length > 0 ? (
        <div className={css.others}>
          <h3>Also selling</h3>
          <ol>
            {others.slice(0, RUNNERS_UP).map((item) => {
              const thumb = photoOf(item.name, "small");
              return (
                <li key={item.name}>
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt="" loading="lazy" />
                  ) : null}
                  <span>{item.name}</span>
                  <strong>{item.qty}</strong>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </section>
  );
}

function Stat({ icon, label, value }: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string; value: string }) {
  return (
    <div className={css.stat}>
      <dt>
        <IconDisc icon={icon} />
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

function Stats({ data }: { data: Dashboard }) {
  const s = data.summary;
  return (
    <dl className={css.stats}>
      <Stat icon={ClipboardDocumentListIcon} label="Orders today" value={String(s.orders)} />
      <Stat icon={ReceiptPercentIcon} label="Paid bills" value={String(s.paidBills)} />
      <Stat icon={GiftTopIcon} label="Tips" value={formatINR(s.tips)} />
      <Stat icon={StarIcon} label="Rating today" value={s.averageRating === undefined ? "None yet" : `${s.averageRating} of 5`} />
    </dl>
  );
}

const STAGES = [
  { key: "waiting", label: "To confirm", tone: "butter" },
  { key: "cooking", label: "In the kitchen", tone: "sky" },
  { key: "ready", label: "Ready to serve", tone: "paper" },
  { key: "late", label: "Running late", tone: "accent" },
] as const satisfies readonly { key: keyof OrderBoard; label: string; tone: string }[];

function OpenOrders({ board, cancelled, mayOpenFloor }: { board: OrderBoard; cancelled: number; mayOpenFloor: boolean }) {
  return (
    <Panel tone="ink" title={board.open === 1 ? "1 open order" : `${board.open} open orders`} icon={ClipboardDocumentListIcon} action={mayOpenFloor ? <ArrowLink href="/staff" label="Open the floor" /> : undefined}>
      <dl className={css.stages}>
        {STAGES.map((stage) => (
          <div key={stage.key} className={css.stage}>
            <dt>{stage.label}</dt>
            <dd>
              {board[stage.key]}
              <Dial share={board.open === 0 ? 0 : board[stage.key] / board.open} tone={stage.tone} />
            </dd>
          </div>
        ))}
      </dl>
      {cancelled > 0 ? <Text className={app.soft}>{cancelled === 1 ? "1 order was cancelled today." : `${cancelled} orders were cancelled today.`}</Text> : null}
    </Panel>
  );
}

function Collected({ data }: { data: Dashboard }) {
  const yesterday = data.week.at(-2)?.collected ?? 0;
  return (
    <Panel tone="butter" title="Collected today" icon={BanknotesIcon} action={<ArrowLink href="/owner/reports" label="Open reports" />}>
      <div className={css.money}>
        <p className={app.figure}>{formatINR(data.summary.collected)}</p>
        <Text color="inherit">Yesterday, whole day: {formatINR(yesterday)}</Text>
      </div>
      <WeekBars days={data.week} caption="Money received per day, last seven days" height={176} />
    </Panel>
  );
}

const CALLING: readonly TableState[] = ["needs_help", "bill_requested"];

function Tables({ data, mayOpenFloor }: { data: Dashboard; mayOpenFloor: boolean }) {
  const calling = data.floor.filter((f) => CALLING.includes(f.state)).length;
  return (
    <Panel tone="sky" title="Tables" icon={UserGroupIcon} action={mayOpenFloor ? <ArrowLink href="/staff" label="Open the floor" /> : undefined}>
      {data.tableCount === 0 ? (
        <Text color="inherit">No tables yet. Add them under Tables and codes.</Text>
      ) : (
        <ArcGauge
          value={String(data.tablesInUse)}
          label={`of ${data.tableCount} in use`}
          parts={[
            { label: "Seated", count: data.tablesInUse - calling, tone: "busy" },
            { label: "Need you", count: calling, tone: "calling" },
            { label: "Free", count: data.tableCount - data.tablesInUse, tone: "free" },
          ]}
        />
      )}
    </Panel>
  );
}

/** First screen of the owner's day: what sells, where the orders are, what came in, who is seated. */
export function TodayBoard({ data, role }: { data: Dashboard; role: StaffRole }) {
  const mayOpenFloor = can(role, "floor:view");
  return (
    <div className={css.board}>
      <TopDish data={data} />
      <div className={css.side}>
        <Stats data={data} />
        <OpenOrders board={data.orderBoard} cancelled={data.summary.cancelledOrders} mayOpenFloor={mayOpenFloor} />
        <div className={css.pair}>
          <Collected data={data} />
          <Tables data={data} mayOpenFloor={mayOpenFloor} />
        </div>
      </div>
    </div>
  );
}
