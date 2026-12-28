"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { PlusIcon } from "@heroicons/react/24/outline";
import { formatINR } from "@/domain";
import { FoodMark } from "../ui/FoodMark";
import { OrderSlip } from "../ui/OrderSlip";
import { WeekBars } from "../ui/WeekBars";
import styles from "../ui/dl.module.css";
import { DISHES, SAMPLE_WEEK } from "./sample";
import css from "./site.module.css";

/** The guest page as it looks on a phone, built from the same parts as the real one. */
export function PhonePreview({ restaurant, table }: { restaurant: string; table: string }) {
  return (
    <VStack className={css.phone} role="img" aria-label={`Guest menu of ${restaurant} on a phone, two dishes in the order`}>
      <VStack className={css.phoneScreen} gap={3} padding={4} aria-hidden="true">
        <HStack hAlign="between" vAlign="center">
          <VStack gap={0}>
            <Text type="supporting">You are at</Text>
            <Text type="large" weight="bold" className={styles.wordmark}>
              {restaurant}
            </Text>
          </VStack>
          <Text className={styles.tableChip}>{table}</Text>
        </HStack>
        <VStack gap={0}>
          {DISHES.slice(0, 4).map((d) => (
            <VStack key={d.name} className={css.phoneDish}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.thumb} alt="" className={css.thumb} />
              <VStack gap={0}>
                <HStack gap={1} vAlign="center">
                  <FoodMark veg={d.veg} />
                  <Text weight="semibold" maxLines={1}>
                    {d.name}
                  </Text>
                </HStack>
                <Text type="supporting" className={styles.num}>
                  {formatINR(d.price)}
                </Text>
              </VStack>
              <VStack className={css.add}>
                <Icon icon={PlusIcon} size="sm" />
              </VStack>
            </VStack>
          ))}
        </VStack>
        <VStack className={css.orderBar}>
          <VStack gap={0}>
            <Text type="supporting" className={css.onInkSoft}>
              2 items
            </Text>
            <Text weight="bold" className={`${css.onInk} ${styles.num}`}>
              {formatINR(74_000)}
            </Text>
          </VStack>
          <Text className={css.orderBarGo} color="inherit">
            View order
          </Text>
        </VStack>
      </VStack>
    </VStack>
  );
}

/** Hero scene: one order as the guest, the kitchen and the owner see it. Sample data, and it says so. */
export function HeroStage({ restaurant, table }: { restaurant: string; table: string }) {
  return (
    <VStack className={css.stageWrap}>
      <VStack className={css.stage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={css.stageDish} src="/demo/dishes/butter-chicken.webp" alt="Butter chicken in a copper bowl" fetchPriority="high" />
        <VStack className={css.stageGrid}>
          <PhonePreview restaurant={restaurant} table={table} />
          <VStack className={css.stageSide}>
            <OrderSlip
              title={`Table ${table}`}
              status="cooking"
              meta="Sent to the kitchen 6 min ago"
              lines={[
                { qty: 1, name: "Paneer Tikka", variantName: "Full" },
                { qty: 1, name: "Butter Chicken", variantName: "Full", note: "Less spicy" },
              ]}
            />
            <VStack className={`${css.tile} ${css.butter}`} gap={2}>
              <Text weight="semibold">Collected this week</Text>
              <WeekBars days={SAMPLE_WEEK} caption="Sample takings for one week" height={104} />
            </VStack>
            <Text type="supporting" className={css.onInkSoft}>
              Sample restaurant and figures.
            </Text>
          </VStack>
        </VStack>
      </VStack>
    </VStack>
  );
}
