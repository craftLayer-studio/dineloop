"use client";

import NextLink from "next/link";
import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArrowUpRightIcon, CheckIcon, PlusIcon } from "@heroicons/react/24/outline";
import { formatINR, PLAN_IDS, PLANS, TRIAL_DAYS, type PlanId } from "@/domain";
import css from "./site.module.css";

export type Tone = "white" | "butter" | "sky" | "mint" | "blush" | "lilac" | "ink";

/** Section with one heading and an optional lead line. */
export function Section({ id, title, lead, children, tight }: { id: string; title: string; lead?: ReactNode; children?: ReactNode; tight?: boolean }) {
  return (
    <VStack as="section" id={id} aria-labelledby={`${id}-h`} className={tight ? css.sectionTight : css.section}>
      <VStack gap={8} className={css.wrap}>
        <VStack gap={4}>
          <h2 id={`${id}-h`} className={css.h2}>
            {title}
          </h2>
          {lead ? <p className={css.lead}>{lead}</p> : null}
        </VStack>
        {children}
      </VStack>
    </VStack>
  );
}

/** First screen of an inner page. */
export function PageIntro({ title, lead, children }: { title: string; lead: ReactNode; children?: ReactNode }) {
  return (
    <VStack as="section" className={`${css.wrap} ${css.hero}`} gap={6}>
      <h1 className={css.display} style={{ maxInlineSize: "14ch" }}>
        {title}
      </h1>
      <p className={css.lead}>{lead}</p>
      {children}
    </VStack>
  );
}

export function Tile({ tone, title, children, span = "", art }: { tone: Tone; title: string; children: ReactNode; span?: string; art?: ReactNode }) {
  return (
    <VStack className={`${css.tile} ${css[tone]} ${span}`}>
      <h3 className={css.h3}>{title}</h3>
      <Text color="inherit" className={css.measure}>
        {children}
      </Text>
      {art}
    </VStack>
  );
}

/**
 * A large tile that opens a page. Next's own link, because Astryx's `Link` wraps its content in one inline text
 * element, so a grid or flex layout on it would not reach the parts inside.
 */
export function OpenTile({
  tone,
  title,
  text,
  href,
  action,
  art,
}: {
  tone: Tone;
  title: string;
  text: string;
  href: string;
  action: string;
  art?: ReactNode;
}) {
  return (
    <NextLink href={href} prefetch={false} className={`${css.tile} ${css[tone]} ${css.openTile}`}>
      <HStack hAlign="between" vAlign="start" gap={3}>
        <h3 className={css.h3}>{title}</h3>
        <span className={css.arrow} style={tone === "ink" ? { background: "var(--dl-on-ink)", color: "var(--dl-ink)" } : undefined}>
          <Icon icon={ArrowUpRightIcon} />
        </span>
      </HStack>
      {art}
      <VStack gap={2}>
        <Text color="inherit">{text}</Text>
        <Text color="inherit" weight="semibold">
          {action}
        </Text>
      </VStack>
    </NextLink>
  );
}

/** What each plan includes today. Anything not built yet is listed as planned, never as included. */
export const PLAN_COPY: Record<PlanId, { for: string; includes: string[]; planned?: string }> = {
  starter: {
    for: "One outlet that wants QR ordering and a calm kitchen.",
    includes: [
      "QR menu and table ordering",
      "Kitchen display by station",
      "Waiter floor and table calls",
      "GST bill, tip and split",
      "Customer list with consent",
      "Review alerts and Google link",
      "Sales reports and CSV",
      "Unlimited tables, orders and staff",
    ],
  },
  growth: {
    for: "One outlet that also wants guests to come back.",
    includes: ["Everything in Starter", "A stamp for every paid visit", "₹150 off after five stamps", "Reward wheel with coupons"],
    planned: "WhatsApp campaigns belong to this plan. Today they run as a simulation in the demo and cannot reach real guests yet.",
  },
  pro: {
    for: "Two or more outlets under one business.",
    includes: ["Everything in Growth", "As many outlets as you run", "Staff limited to one outlet or given all", "One sign-in to switch between them"],
    planned: "Inventory and POS links are planned, not included.",
  },
};

export function PlanCards() {
  return (
    <VStack className={css.bento}>
      {PLAN_IDS.map((id) => {
        const plan = PLANS[id];
        const copy = PLAN_COPY[id];
        const featured = id === "growth";
        return (
          <VStack key={id} className={`${css.tile} ${css.span2} ${featured ? css.ink : css.white}`} gap={5}>
            <VStack gap={2}>
              <h3 className={css.h3}>{plan.name}</h3>
              <Text color="inherit" className={`${css.planFor} ${featured ? css.onInkSoft : ""}`}>
                {copy.for}
              </Text>
            </VStack>
            <VStack gap={1}>
              <p className={css.price}>{formatINR(plan.monthly)}</p>
              <Text color="inherit" className={featured ? css.onInkSoft : undefined}>
                a month{plan.perOutlet ? " per outlet" : ""}, or {formatINR(plan.yearly)} a year. GST extra.
              </Text>
            </VStack>
            <Button
              label="Start free trial"
              aria-label={`Start free trial, then choose ${plan.name}`}
              variant={featured ? "primary" : "secondary"}
              href="/auth/sign-up"
              width="100%"
              className={css.cta}
            />
            <Ticks items={copy.includes} />
            {copy.planned ? (
              <Text type="supporting" color="inherit" className={featured ? css.onInkSoft : undefined}>
                {copy.planned}
              </Text>
            ) : null}
          </VStack>
        );
      })}
    </VStack>
  );
}

export function Ticks({ items }: { items: readonly string[] }) {
  return (
    <ul className={css.ticks}>
      {items.map((item) => (
        <li key={item} className={css.tick}>
          <CheckIcon aria-hidden="true" strokeWidth={2.2} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export interface Question {
  q: string;
  a: string;
}

export function Questions({ items }: { items: readonly Question[] }) {
  return (
    <VStack className={css.faq} gap={0}>
      {items.map((x) => (
        <details key={x.q}>
          <summary>
            {x.q}
            <PlusIcon aria-hidden="true" />
          </summary>
          <p className={`${css.measure} ${css.answer}`}>{x.a}</p>
        </details>
      ))}
    </VStack>
  );
}

export function StartButtons({ secondary = { label: "Try the live demo", href: "/demo" }, onInk = false }: { secondary?: { label: string; href: string }; onInk?: boolean }) {
  return (
    <HStack gap={3} wrap="wrap" className={css.starts}>
      <Button label={`Start free for ${TRIAL_DAYS} days`} variant="primary" href="/auth/sign-up" className={css.cta} />
      <Button label={secondary.label} variant={onInk ? "ghost" : "secondary"} href={secondary.href} className={`${css.cta} ${onInk ? css.ctaOutline : ""}`} />
    </HStack>
  );
}

/** Closing panel of every public page. */
export function ClosingPanel() {
  return (
    <VStack className={css.stageWrap} style={{ paddingBlockEnd: "clamp(3rem, 6vw, 5rem)" }}>
      <VStack className={`${css.stage} ${css.accentPanel}`} gap={6}>
        <h2 className={css.h2}>Put a code on table one tonight.</h2>
        <p className={css.lead}>Paste your price list, add your tables, print the codes. Your menu stays a draft until you publish it.</p>
        <HStack gap={3} wrap="wrap">
          <Button label={`Start free for ${TRIAL_DAYS} days`} variant="primary" href="/auth/sign-up" className={`${css.cta} ${css.ctaPaper}`} />
          <Button label="Talk to us" variant="ghost" href="/contact" className={`${css.cta} ${css.ctaOutline}`} />
        </HStack>
      </VStack>
    </VStack>
  );
}
