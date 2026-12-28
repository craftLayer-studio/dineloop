"use client";

import { useState } from "react";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR, type Paise } from "@/domain";
import css from "./chart.module.css";

export interface DayBar {
  /** Calendar day, "2026-12-28". */
  date: string;
  collected: Paise;
}

const name = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });

/**
 * Money received per day: one series, so one colour, with today picked out. Past days are dotted, today is solid. The
 * amount stands on the bar that is hovered or tapped, else on today; the same numbers are in a table for screen readers.
 */
export function WeekBars({ days, caption, height = 168 }: { days: DayBar[]; caption: string; height?: number }) {
  const [active, setActive] = useState<number>();
  const max = Math.max(...days.map((d) => d.collected), 1);
  const last = days.length - 1;
  const shown = active ?? last;
  const dense = days.length > 14;
  const edge = (i: number) => (i === 0 ? css.bubbleStart : i === last ? css.bubbleEnd : "");
  return (
    <VStack gap={2}>
      {dense ? (
        <HStack gap={2} vAlign="end" aria-live="off">
          <Text weight="semibold" className={css.value}>
            {formatINR(days[shown].collected)}
          </Text>
          <Text type="supporting" color="inherit">
            {shown === last ? "today" : name(days[shown].date, { weekday: "short", day: "numeric", month: "short" })}
          </Text>
        </HStack>
      ) : null}
      <div className={`${css.plot} ${dense ? css.dense : ""}`} style={{ blockSize: height }} aria-hidden="true" onPointerLeave={() => setActive(undefined)}>
        {days.map((d, i) => (
          <div key={d.date} className={css.slot} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
            <div className={css.well}>
              <div
                className={`${css.bar} ${i === last ? css.barToday : ""} ${i === active ? css.barActive : ""}`}
                style={{ blockSize: `${d.collected === 0 ? 0 : Math.max(2, (d.collected / max) * 100)}%` }}
              >
                {!dense && i === shown ? <span className={`${css.bubble} ${edge(i)}`}>{formatINR(d.collected)}</span> : null}
              </div>
            </div>
            {dense ? null : <span className={`${css.tick} ${i === shown ? css.tickOn : ""}`}>{name(d.date, { weekday: "short" })}</span>}
          </div>
        ))}
      </div>
      {dense ? (
        <HStack hAlign="between">
          <Text type="supporting" color="inherit">{name(days[0].date, { day: "numeric", month: "short" })}</Text>
          <Text type="supporting" color="inherit">{name(days[last].date, { day: "numeric", month: "short" })}</Text>
        </HStack>
      ) : null}
      <table className={css.srOnly}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Collected</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{name(d.date, { weekday: "long", day: "numeric", month: "long" })}</th>
              <td>{formatINR(d.collected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </VStack>
  );
}
