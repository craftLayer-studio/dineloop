"use client";

import { formatINR } from "@/domain";
import { WeekBars } from "../ui/WeekBars";
import { DISHES, SAMPLE_WEEK } from "./sample";
import css from "./site.module.css";

/** Three dishes as a guest meets them. */
export function GuestArt() {
  return (
    <div className={`${css.seatArt} ${css.seatDishes}`} aria-hidden="true">
      {DISHES.slice(0, 3).map((d) => (
        <span key={d.id} className={css.seatDish}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.thumb} alt="" loading="lazy" />
          {formatINR(d.price)}
        </span>
      ))}
    </div>
  );
}

const TICKETS = [
  { table: "T2", dish: "2× Butter Naan", time: "4 of 8 min", done: 50 },
  { table: "T4", dish: "1× Paneer Tikka", time: "12 of 15 min", done: 80 },
];

export function KitchenArt() {
  return (
    <div className={css.seatArt} aria-hidden="true">
      {TICKETS.map((t) => (
        <span key={t.table} className={css.seatTicket}>
          <strong>{t.table}</strong>
          <span>{t.dish}</span>
          <span className={css.onInkSoft}>{t.time}</span>
          <span className={css.seatBar}>
            <i style={{ inlineSize: `${t.done}%` }} />
          </span>
        </span>
      ))}
    </div>
  );
}

const TABLES = [
  { label: "T1", state: "Eating" },
  { label: "T2", state: "Ordering" },
  { label: "T3", state: "Needs help", isUrgent: true },
];

export function FloorArt() {
  return (
    <div className={`${css.seatArt} ${css.seatTables}`} aria-hidden="true">
      {TABLES.map((t) => (
        <span key={t.label} className={`${css.seatTable} ${t.isUrgent ? css.seatTableOn : ""}`}>
          <strong>{t.label}</strong>
          {t.state}
        </span>
      ))}
    </div>
  );
}

export function OwnerArt() {
  return (
    <div className={css.seatArt} aria-hidden="true">
      <WeekBars days={SAMPLE_WEEK} caption="Sample takings for one week" height={72} />
    </div>
  );
}

/** One bill, all of it paid to the restaurant. */
export function PaidArt() {
  return (
    <dl className={`${css.receipt} ${css.paid}`}>
      <dt>Table T4 paid</dt>
      <dd>{formatINR(92_000)}</dd>
      <dt>Our commission</dt>
      <dd>{formatINR(0)}</dd>
      <dt className={css.receiptTotal}>To your UPI ID</dt>
      <dd className={css.receiptTotal}>{formatINR(92_000)}</dd>
    </dl>
  );
}
