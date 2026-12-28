"use client";

import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { DishSticker, Doodle, Phone, TapedPhoto } from "../ui/Paper";
import paper from "../ui/paper.module.css";
import css from "./collage.module.css";
import { StartButtons } from "./parts";
import site from "./site.module.css";

const DISH = "/demo/dishes";
export const SCREENS = {
  menu: "/demo/screens/menu.webp",
  floor: "/demo/screens/floor.webp",
  today: "/demo/screens/today.webp",
  desk: "/demo/screens/desk.webp",
  kitchen: "/demo/screens/kitchen.webp",
} as const;

/** First screen of the home page: the promise, and the product in the middle of its table. */
export function HeroStage() {
  return (
    <VStack as="section" className={site.stageWrap}>
      <VStack className={`${css.hero} ${paper.grain}`}>
        <VStack gap={6} className={css.heroText}>
          <h1 className={site.display}>One slip runs the whole table.</h1>
          <p className={site.lead}>
            Guests scan and order. The kitchen cooks from the same slip. They pay by UPI at the table, and a stamp card gives them a reason to come back.
          </p>
          <StartButtons onInk />
          <Text type="supporting" className={site.onInkSoft}>
            No card needed. Guests never install an app.
          </Text>
        </VStack>
        <div className={css.collage}>
          <TapedPhoto src={`${DISH}/veg-biryani-640.webp`} lean={-5} tape={7} className={css.photoA} />
          <TapedPhoto src={`${DISH}/chicken-65-640.webp`} lean={4} tape={-6} className={css.photoB} />
          <Phone src={SCREENS.today} alt="The owner's day: money collected, open orders and tables in use" className={css.phoneBack} eager />
          <Phone src={SCREENS.menu} alt="A guest's menu on a phone with two dishes in the order" className={css.phoneFront} eager />
          <DishSticker src={`${DISH}/butter-chicken-640.webp`} lean={-8} className={css.stickerA} />
          <Doodle kind="chai" lean={9} className={css.doodleA} />
          <Doodle kind="chilli" lean={-10} className={css.doodleB} />
          <Doodle kind="samosa" lean={8} className={css.doodleC} />
        </div>
        <Text type="supporting" className={`${site.onInkSoft} ${css.note}`}>
          Real screens of the demo restaurant. Its name and figures are made up.
        </Text>
      </VStack>
    </VStack>
  );
}
