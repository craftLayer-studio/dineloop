"use client";

import { useEffect, useRef, useState } from "react";
import { groupByCategory, type Menu } from "@/domain";
import css from "./guest.module.css";

/** Which part of the screen decides the current category: a thin band below the pinned tabs. */
const READING_BAND = "-25% 0px -70% 0px";
const PILL_INSET = 16;

/** Category pills that stay in view and follow the scroll. */
export function CategoryNav({ menu }: { menu: Menu }) {
  const categories = groupByCategory(menu).map((g) => g.category);
  const ids = categories.map((c) => c.id).join("|");
  const [active, setActive] = useState(categories[0]?.id);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id.slice("cat-".length));
      },
      { rootMargin: READING_BAND },
    );
    for (const id of ids.split("|")) {
      const section = document.getElementById(`cat-${id}`);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [ids]);

  useEffect(() => {
    const pill = nav.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!pill) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    nav.current?.scrollTo({ left: pill.offsetLeft - PILL_INSET, behavior: still ? "auto" : "smooth" });
  }, [active]);

  return (
    <nav ref={nav} aria-label="Menu categories" className={css.pills}>
      {categories.map((c) => (
        <a
          key={c.id}
          href={`#cat-${c.id}`}
          aria-current={c.id === active ? "true" : undefined}
          className={`${css.pill} ${c.id === active ? css.pillOn : ""}`}
          onClick={() => setActive(c.id)}
        >
          {c.name}
        </a>
      ))}
    </nav>
  );
}
