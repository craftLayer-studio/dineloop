"use client";

import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { CONTACT_EMAIL, mailto } from "./links";
import page from "./pages.module.css";
import { Section } from "./parts";
import { SiteShell } from "./SiteShell";
import css from "./site.module.css";

const TOPICS = [
  {
    title: "You run a restaurant or a campus",
    text: "Tell us the city, how many tables or counters you have, and what slows a busy evening down.",
    action: "Write about a pilot",
    subject: "Trying DineLoop",
  },
  {
    title: "Something is not working",
    text: "Tell us the outlet, the screen, what you tapped and what you saw. A screenshot helps.",
    action: "Report a problem",
    subject: "Problem with DineLoop",
  },
  {
    title: "It is about your personal data",
    text: "Name the restaurant you visited and the number you gave there. We need both to find your record.",
    action: "Ask about your data",
    subject: "My personal data",
  },
];

export function ContactPage() {
  return (
    <SiteShell>
      <VStack as="section" className={`${css.wrap} ${css.hero}`} gap={8}>
        <h1 className={css.display}>Write to us.</h1>
        <p className={css.lead}>One address reaches the studio that builds DineLoop.</p>
        <div>
          <a href={`mailto:${CONTACT_EMAIL}`} className={page.address}>
            {CONTACT_EMAIL}
          </a>
        </div>
      </VStack>

      <VStack className={css.wrap}>
        <ul className={page.roles}>
          {TOPICS.map((t) => (
            <li key={t.subject} className={page.answerRow}>
              <h2 className={css.h3}>{t.title}</h2>
              <VStack gap={4} hAlign="start">
                <Text type="large" className={css.measure}>
                  {t.text}
                </Text>
                <Button label={t.action} variant="secondary" size="lg" href={mailto(t.subject)} />
              </VStack>
            </li>
          ))}
        </ul>
      </VStack>

      <Section id="guests" tight title="At a table right now?" lead="Ask your waiter about an order or a bill. Payments are between you and the restaurant, so we cannot change or refund one." />
    </SiteShell>
  );
}
