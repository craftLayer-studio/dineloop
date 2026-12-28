"use client";

import { useId, type ReactNode } from "react";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import css from "./app.module.css";

export type PanelTone = "white" | "butter" | "sky" | "mint" | "blush" | "lilac" | "ink";
type Span = 2 | 3 | 4 | 6;

/** Grid of tiles. Six columns on a desktop, one on a phone. */
export function Bento({ children }: { children: ReactNode }) {
  return <VStack className={css.bento}>{children}</VStack>;
}

/** One tile: a titled section on its own surface. */
export function Panel({
  title,
  tone = "white",
  span = 6,
  action,
  children,
}: {
  title?: string;
  tone?: PanelTone;
  span?: Span;
  action?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <VStack as="section" className={`${css.panel} ${css[tone]} ${css[`span${span}`]}`} aria-labelledby={title ? id : undefined}>
      {title ? (
        <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
          <h2 id={id} className={css.panelTitle}>
            {title}
          </h2>
          {action}
        </HStack>
      ) : null}
      {children}
    </VStack>
  );
}

/** A number with its label under it. `big` is for the one figure a tile is about. */
export function Figure({ value, label, note, big = false }: { value: string; label: string; note?: string; big?: boolean }) {
  return (
    <VStack gap={big ? 2 : 1}>
      <p className={big ? css.figure : css.figureSmall}>{value}</p>
      <VStack gap={0}>
        <Text color="inherit" weight="medium">
          {label}
        </Text>
        {note ? (
          <Text type="supporting" color="inherit">
            {note}
          </Text>
        ) : null}
      </VStack>
    </VStack>
  );
}

/** `compact` is for counts of a few digits; amounts in rupees need the wider columns. */
export function Figures({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return <VStack className={`${css.figures} ${compact ? css.figuresCompact : ""}`}>{children}</VStack>;
}

/** Length of one amount against the largest in its list, with the amount written next to it. */
export function ShareBar({ label, value, share }: { label: string; value: string; share: number }) {
  return (
    <VStack className={css.share}>
      <HStack hAlign="between" gap={3}>
        <Text color="inherit">{label}</Text>
        <Text color="inherit" weight="semibold" className={css.num}>
          {value}
        </Text>
      </HStack>
      <div className={css.shareTrack} aria-hidden="true">
        <div className={css.shareFill} style={{ inlineSize: `${Math.max(1, Math.round(share * 100))}%` }} />
      </div>
    </VStack>
  );
}
