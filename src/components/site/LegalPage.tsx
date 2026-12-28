"use client";

import type { ReactNode } from "react";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import page from "./pages.module.css";
import { PageIntro } from "./parts";
import { SiteShell } from "./SiteShell";
import css from "./site.module.css";

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** Privacy, terms and refunds: contents beside the text, with the draft note where nobody can miss it. */
export function LegalPage({ title, lead, sections }: { title: string; lead: string; sections: readonly LegalSection[] }) {
  return (
    <SiteShell>
      <PageIntro title={title} lead={lead}>
        <VStack className={page.draft} gap={1} role="note">
          <Text weight="semibold" color="inherit">
            Working draft, awaiting legal review
          </Text>
          <Text color="inherit" className={css.measure}>
            This describes how DineLoop works on 28 December 2026. A lawyer has not reviewed it. Company details, a grievance contact and governing law
            will be added after that review.
          </Text>
        </VStack>
      </PageIntro>
      <VStack className={`${css.wrap} ${page.legal}`} style={{ paddingBlockEnd: "clamp(4rem, 9vw, 7.5rem)" }}>
        <nav aria-label="On this page" className={page.contents}>
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={page.contentsLink}>
              {s.title}
            </a>
          ))}
        </nav>
        <article className={css.prose}>
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              {s.body}
            </section>
          ))}
        </article>
      </VStack>
    </SiteShell>
  );
}
