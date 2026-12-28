import type { ReactNode } from "react";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import css from "./business/business.module.css";
import { Brand } from "./ui/Brand";
import { OrderSlip } from "./ui/OrderSlip";
import app from "./ui/app.module.css";

/** Frame of the account screens: the form on paper, a plate and its order slip on ink beside it. */
export function AuthShell({
  title,
  description,
  children,
  footer,
  wide = false,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <VStack className={css.split}>
      <VStack className={css.formSide}>
        <VStack as="header" hAlign="start">
          <Link href="/" color="primary" aria-label="DineLoop home">
            <Brand />
          </Link>
        </VStack>
        <VStack as="main" id="main" gap={6} className={`${css.formBody} ${wide ? css.formBodyWide : ""}`}>
          <VStack gap={2}>
            <h1 className={app.pageTitle}>{title}</h1>
            {description ? (
              <Text color="secondary" className={app.measure}>
                {description}
              </Text>
            ) : null}
          </VStack>
          {children}
        </VStack>
        {footer ? <VStack as="footer">{footer}</VStack> : <span />}
      </VStack>
      <VStack as="aside" className={css.inkSide} aria-label="Sample order">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/dishes/paneer-tikka.webp" alt="" className={css.inkPhoto} loading="lazy" />
        <VStack className={css.inkSlip}>
          <OrderSlip
            title="Table T4"
            status="ready"
            meta="Sample order, 14 min in the kitchen"
            lines={[
              { qty: 1, name: "Paneer Tikka", variantName: "Full" },
              { qty: 2, name: "Butter Naan", variantName: "Regular" },
              { qty: 1, name: "Dal Makhani", variantName: "Half", note: "Less butter" },
            ]}
          />
        </VStack>
      </VStack>
    </VStack>
  );
}
