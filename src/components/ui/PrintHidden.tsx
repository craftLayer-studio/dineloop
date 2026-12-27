"use client";

import type { ReactNode } from "react";
import { VStack } from "@astryxdesign/core/Stack";
import styles from "./dl.module.css";

/** Content that should not appear on paper (tools above a printable sheet). */
export function PrintHidden({ children }: { children: ReactNode }) {
  return <VStack className={styles.noPrint}>{children}</VStack>;
}
