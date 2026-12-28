"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";

/** Why a screen of the shared demo has no controls. */
export function ReadOnlyDemo({ what }: { what: string }) {
  return (
    <Banner
      status="info"
      title={`Read only in the demo: ${what}`}
      description="Everyone shares this demo, so nobody can change it. In your own restaurant you can."
      endContent={<Button label="Start free" size="sm" variant="secondary" href="/auth/sign-up" />}
    />
  );
}
