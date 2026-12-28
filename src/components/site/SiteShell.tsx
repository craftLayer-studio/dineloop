"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Bars2Icon } from "@heroicons/react/24/outline";
import { Brand } from "../ui/Brand";
import { CONTACT_EMAIL, FOOTER_GROUPS, HEADER_LINKS } from "./links";
import css from "./site.module.css";

function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <VStack as="header" className={css.header}>
      <HStack gap={3} hAlign="between" vAlign="center" className={css.headerBar}>
        <Link href="/" color="primary" aria-label="DineLoop home" className={css.headerLink} style={{ paddingInline: 0 }}>
          <Brand />
        </Link>
        <HStack as="nav" aria-label="Main" gap={0} className={css.headerNav}>
          {HEADER_LINKS.map((l) => (
            <Link key={l.href} href={l.href} color="primary" className={css.headerLink}>
              {l.label}
            </Link>
          ))}
        </HStack>
        <HStack gap={1} vAlign="center">
          <Link href="/auth/sign-in" color="primary" className={`${css.headerLink} ${css.headerSignIn}`}>
            Sign in
          </Link>
          <Button label="Start free" variant="primary" href="/auth/sign-up" className={css.ctaInk} />
          <IconButton label="Open menu" variant="ghost" icon={<Icon icon={Bars2Icon} />} className={css.menuButton} onClick={() => setOpen(true)} />
        </HStack>
      </HStack>
      <MobileNav isOpen={open} onOpenChange={setOpen} label="Main menu" side="end">
        <VStack gap={1} padding={3}>
          {[...HEADER_LINKS, { href: "/auth/sign-in", label: "Sign in" }, { href: "/contact", label: "Contact" }].map((l) => (
            <Link key={l.href} href={l.href} color="primary" className={css.headerLink} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </VStack>
      </MobileNav>
    </VStack>
  );
}

function SiteFooter() {
  return (
    <VStack as="footer" className={css.footer}>
      <VStack gap={10} className={`${css.wrap} ${css.sectionTight}`}>
        <VStack className={css.footerGrid}>
          <VStack gap={3}>
            <Brand tone="ink" />
            <Text className={css.onInkSoft}>QR ordering, kitchen, billing and repeat guests for Indian restaurants.</Text>
          </VStack>
          {FOOTER_GROUPS.map((group) => (
            <VStack as="nav" key={group.title} gap={1} aria-label={group.title}>
              <Text weight="semibold" className={css.onInk}>
                {group.title}
              </Text>
              {group.links.map((l) => (
                <Link key={l.href} href={l.href} className={css.footerLink}>
                  {l.label}
                </Link>
              ))}
            </VStack>
          ))}
        </VStack>
        <HStack gap={4} hAlign="between" wrap="wrap">
          <Link href={`mailto:${CONTACT_EMAIL}`} className={css.footerLink}>
            {CONTACT_EMAIL}
          </Link>
          <Link href="https://craftlayer.store" className={css.footerLink}>
            Made by CraftLayer Studio, India
          </Link>
        </HStack>
      </VStack>
    </VStack>
  );
}

/** Frame of every public page. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <VStack gap={0} minHeight="100dvh" className={css.page}>
      <SiteHeader />
      <VStack as="main" id="main" gap={0}>
        {children}
      </VStack>
      <SiteFooter />
    </VStack>
  );
}
