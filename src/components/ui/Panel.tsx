"use client";

import Link from "next/link";
import { useId, type ComponentType, type ReactNode, type SVGProps } from "react";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import css from "./app.module.css";

export type PanelTone = "white" | "butter" | "sky" | "mint" | "blush" | "lilac" | "ink";
type Span = 2 | 3 | 4 | 6;
type IconType = ComponentType<SVGProps<SVGSVGElement>>;

/** Grid of tiles. Six columns on a desktop, one on a phone. */
export function Bento({ children }: { children: ReactNode }) {
  return <VStack className={css.bento}>{children}</VStack>;
}

/** A tile that is still loading, with the corners of the tile that will take its place. */
export function TileSkeleton({ height, index }: { height: number; index?: number }) {
  return <Skeleton height={height} index={index} style={{ borderRadius: "1.75rem" }} />;
}

/** Line icon in a hairline circle, in front of a tile's title. */
export function IconDisc({ icon: Glyph }: { icon: IconType }) {
  return (
    <span className={css.disc} aria-hidden="true">
      <Glyph />
    </span>
  );
}

/** Round arrow that opens the screen behind a tile. The label is read out and shown on hover. */
export function ArrowLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={css.arrowLink} aria-label={label} title={label}>
      <ArrowUpRightIcon aria-hidden="true" />
    </Link>
  );
}

/** One tile: a titled section on its own surface. */
export function Panel({
  title,
  icon,
  tone = "white",
  span = 6,
  action,
  children,
}: {
  title?: string;
  icon?: IconType;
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
          <div className={css.panelHead}>
            {icon ? <IconDisc icon={icon} /> : null}
            <h2 id={id} className={css.panelTitle}>
              {title}
            </h2>
          </div>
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
