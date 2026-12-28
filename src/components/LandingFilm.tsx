"use client";

import { useEffect, useRef } from "react";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import styles from "./ui/dl.module.css";

/**
 * Demo film, made by scripts/film.py from the real demo screens. It starts by itself the first time it is in view, without
 * sound; after that the visitor's own play and pause stand. Visitors who asked for reduced motion get its poster.
 */
export function LandingFilm() {
  const film = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = film.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        // A browser that saves data or battery may refuse; the play button is still there.
        void video.play().catch(() => undefined);
      },
      { threshold: 0.5 },
    );
    seen.observe(video);
    return () => seen.disconnect();
  }, []);

  return (
    <Card padding={0} className={styles.filmCard}>
      <VStack gap={0}>
        <video
          ref={film}
          className={styles.film}
          muted
          loop
          playsInline
          controls
          preload="metadata"
          poster="/demo/dineloop-intro.jpg"
          aria-label="DineLoop in twenty-five seconds, without sound: a guest's menu on a phone, the kitchen screen, the waiter's floor, the paid bill and the owner's day."
        >
          <source src="/demo/dineloop-intro.mp4" type="video/mp4" />
        </video>
        {/* Shown only when the visitor asked for reduced motion. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.filmPoster}
          src="/demo/dineloop-intro.jpg"
          alt="One slip runs the whole table. Three taped photos of dishes from the demo menu."
        />
        <Text type="supporting" color="inherit" className={styles.filmCaption}>
          Real screens from the demo restaurant. Its name and figures are made up.
        </Text>
      </VStack>
    </Card>
  );
}
