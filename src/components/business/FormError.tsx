"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";

/** Error above a form. The live region is always there, so a screen reader hears an error that appears later. */
export function FormError({ message }: { message?: string }) {
  return <VStack aria-live="assertive">{message ? <Banner status="error" title={message} /> : null}</VStack>;
}
