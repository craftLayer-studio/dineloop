import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import styles from "./ui/dl.module.css";

/** Full-bleed demo film. Autoplays muted, like a Meta product page; the poster stays up when motion is reduced. */
export function LandingFilm() {
  return (
    <Card padding={0} className={styles.filmCard}>
      <VStack gap={0}>
        <video
          className={styles.film}
          autoPlay
          muted
          loop
          playsInline
          controls
          preload="metadata"
          poster="/demo/dineloop-intro.jpg"
          aria-label="DineLoop demo intro: scan a table, send the slip to the kitchen, pay, and come back. Campus counters are in the same demo."
        >
          <source src="/demo/dineloop-intro.mp4" type="video/mp4" />
        </video>
        {/* Shown only when the visitor asked for reduced motion. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.filmPoster}
          src="/demo/dineloop-intro.jpg"
          alt="DineLoop demo intro still: scan the table, send the slip, pay, and come back."
        />
        <Text type="supporting" color="secondary" className={styles.filmCaption}>
          Intro film of the live demo: table QR, kitchen slip, UPI bill, loyalty, then campus counters.
        </Text>
      </VStack>
    </Card>
  );
}
