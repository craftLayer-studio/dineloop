import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import styles from "./ui/dl.module.css";

/** Demo film, made by scripts/film.py from the real demo screens. Visitors who asked for reduced motion get its poster. */
export function LandingFilm() {
  return (
    <Card padding={0} className={styles.filmCard}>
      <VStack gap={0}>
        <video
          className={styles.film}
          muted
          loop
          playsInline
          controls
          preload="metadata"
          poster="/demo/dineloop-intro.jpg"
          aria-label="DineLoop in twenty seconds, without sound: a guest's menu on a phone, the kitchen screen, the waiter's floor and the owner's day."
        >
          <source src="/demo/dineloop-intro.mp4" type="video/mp4" />
        </video>
        {/* Shown only when the visitor asked for reduced motion. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.filmPoster}
          src="/demo/dineloop-intro.jpg"
          alt="One slip runs the whole table. A bowl of butter chicken from the demo menu."
        />
        <Text type="supporting" color="inherit" className={styles.filmCaption}>
          Real screens from the demo restaurant. Its name and figures are made up.
        </Text>
      </VStack>
    </Card>
  );
}
