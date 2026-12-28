"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { mailto } from "./links";
import page from "./pages.module.css";
import { PageIntro, Section } from "./parts";
import { SiteShell } from "./SiteShell";
import css from "./site.module.css";

const ANSWERS = [
  {
    q: "Can another restaurant see my data?",
    a: "No. Every request works inside one business, and the database itself filters each table to that business. If a screen asked for someone else's order by mistake, the database would return nothing. Automated tests try to cross that line on every change we make.",
  },
  {
    q: "Who on my team can see what?",
    a: "Nine roles decide which screens and actions a person gets. The server checks the role again on every page and every request. Remove someone and their next tap is refused.",
  },
  {
    q: "What if a staff phone is lost?",
    a: "Sign out on every device from the account menu, or remove the person from the team.",
  },
  {
    q: "What if an invitation link leaks?",
    a: "It works once, for seven days, and only for the email address you invited. We keep a fingerprint of the link, not the link.",
  },
  {
    q: "What if someone copies a table code?",
    a: "Issue a new code and the old one stops working straight away. Orders are also limited per visitor, and a waiter confirms each one before the kitchen sees it.",
  },
  {
    q: "What do you know about cards and UPI?",
    a: "The amount, the method and who confirmed it. DineLoop never asks for a card number, a UPI PIN or a bank password. Guests pay in their own UPI app.",
  },
  {
    q: "Who changed that price?",
    a: "The activity log keeps a name and a time for changes to the menu, tables, settings and team, and for payments your staff confirm or refuse. The app can add to it and read it, and cannot edit it.",
  },
  {
    q: "Where is the data?",
    a: "The app runs on Cloudflare. The database and the sign-in service run on Neon, in Singapore. The site is served over HTTPS only.",
  },
];

const MISSING = ["Two-step sign-in", "An outside security audit or certification", "Automatic deletion of old records", "An uptime guarantee or a status page"];

export function SecurityPage() {
  return (
    <SiteShell>
      <PageIntro title="Your guests trust you. Here is what we do with that." lead="Plain answers about how DineLoop keeps one restaurant's data away from everyone else's, and what is still missing." />

      <VStack className={css.wrap}>
        <dl className={page.answers}>
          {ANSWERS.map((x) => (
            <div key={x.q} className={page.answerRow}>
              <dt className={css.h3}>{x.q}</dt>
              <dd>
                <Text type="large" className={css.measure}>
                  {x.a}
                </Text>
              </dd>
            </div>
          ))}
        </dl>
      </VStack>

      <Section id="missing" title="What we do not have yet">
        <VStack className={page.ledger}>
          <PlainList items={MISSING} />
          <VStack className={`${css.tile} ${css.ink}`} gap={4}>
            <h3 className={css.h3}>Found a problem?</h3>
            <Text color="inherit" type="large">
              Tell us what you did and what you saw. Please stop there, and do not open anyone else&apos;s data.
            </Text>
            <HStack>
              <Button label="Report it by email" variant="primary" href={mailto("Security problem")} className={css.cta} />
            </HStack>
          </VStack>
        </VStack>
      </Section>
    </SiteShell>
  );
}

function PlainList({ items }: { items: readonly string[] }) {
  return (
    <ul className={page.ledgerList}>
      {items.map((item) => (
        <li key={item}>
          <Text type="large">{item}</Text>
        </li>
      ))}
    </ul>
  );
}
