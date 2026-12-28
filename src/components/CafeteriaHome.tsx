"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useLive } from "@/lib/live";
import type { CafeteriaSiteView } from "@/server/store";
import { OpenTile, PageIntro, Section, type Tone } from "./site/parts";
import { SiteShell } from "./site/SiteShell";
import css from "./site/site.module.css";

const COUNTER_TONES: readonly Tone[] = ["butter", "mint", "sky", "blush"];

const STAFF_SCREENS = [
  { label: "Counter queue", href: "/login?as=waiter&next=/cafeteria/queue" },
  { label: "Institution report", href: "/login?as=owner&next=/institution" },
  { label: "Counter codes", href: "/login?as=owner&next=/cafeteria/qr" },
];

/** Public demo of the campus cafeteria: every counter, the made-up campus IDs and the staff side. */
export function CafeteriaHome() {
  const live = useLive<CafeteriaSiteView>("/api/cafeteria");
  const { data } = live;
  return (
    <SiteShell>
      <PageIntro
        title={data?.site.name ?? "Campus cafeteria"}
        lead="Scan a counter's code, order with a campus ID and collect with a token. The institution's meal rules decide who pays what. This campus and its people are made up, and nothing is charged."
      >
        <HStack gap={3} wrap="wrap">
          {STAFF_SCREENS.map((s, i) => (
            <Button key={s.href} label={s.label} variant={i === 0 ? "primary" : "secondary"} href={s.href} className={css.cta} />
          ))}
        </HStack>
      </PageIntro>

      <Section id="counters" tight title="Pick a counter">
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        <VStack className={css.bento}>
          {data
            ? data.outlets.map((outlet, i) => (
                <VStack key={outlet.id} className={css.span2}>
                  <OpenTile tone={COUNTER_TONES[i % COUNTER_TONES.length]} title={outlet.name} text={outlet.vendorName} href={outlet.href} action="Order here" />
                </VStack>
              ))
            : [0, 1, 2].map((i) => (
                <VStack key={i} className={css.span2}>
                  <Skeleton index={i} height={176} />
                </VStack>
              ))}
        </VStack>
      </Section>

      <Section id="ids" tight title="Borrow a campus ID" lead="Type one of these at a counter. Each group has its own meal benefit.">
        <VStack className={css.bento}>
          {(data?.demoMembers ?? []).map((member) => (
            <VStack key={member.code} className={`${css.tile} ${css.white} ${css.span2}`}>
              <h3 className={css.h3}>{member.code}</h3>
              <VStack gap={0}>
                <Text weight="semibold">{member.name}</Text>
                <Text color="secondary">{member.group}</Text>
              </VStack>
            </VStack>
          ))}
        </VStack>
      </Section>
    </SiteShell>
  );
}
