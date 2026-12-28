"use client";

import { formatINR } from "@/domain";
import { DishSticker } from "../ui/Paper";
import { WeekBars } from "../ui/WeekBars";
import { DISHES, SAMPLE_WEEK } from "./sample";
import css from "./site.module.css";

/** Three dishes as a guest meets them. */
export function GuestArt() {
  return (
    <div className={`${css.seatArt} ${css.seatDishes}`} aria-hidden="true">
      {DISHES.slice(0, 3).map((d, i) => (
        <span key={d.id} className={css.seatDish}>
          <DishSticker src={d.thumb} lean={(i - 1) * 6} />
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

const ROLES = ["Owner", "Manager", "Waiter", "Kitchen", "Cashier", "Accountant"];

export function RolesArt() {
  return (
    <div className={`${css.paid} ${css.chips}`} aria-hidden="true">
      {ROLES.map((role) => (
        <span key={role} className={css.chip}>
          {role}
        </span>
      ))}
    </div>
  );
}

export function RatingArt() {
  return (
    <div className={css.paid} aria-hidden="true">
      <strong>2 of 5, table T4</strong>
      <br />
      “Dal was cold and we waited long for the bill.”
    </div>
  );
}

export function ActivityArt() {
  return (
    <dl className={`${css.receipt} ${css.paid}`} aria-hidden="true">
      <dt>Vikram changed Dal Makhani</dt>
      <dd>7:42 pm</dd>
      <dt>Ravi confirmed ₹920 by UPI</dt>
      <dd>8:15 pm</dd>
      <dt>Meera invited a cashier</dt>
      <dd>9:03 pm</dd>
    </dl>
  );
}
