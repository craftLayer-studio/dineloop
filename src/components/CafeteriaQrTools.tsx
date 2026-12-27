"use client";

import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { PrinterIcon } from "@heroicons/react/24/outline";

/** Print the cafeteria counter QR sheet. Restaurant table tools stay on /owner/qr. */
export function CafeteriaQrTools() {
  return (
    <HStack>
      <Button label="Print QR sheet" variant="primary" icon={<Icon icon={PrinterIcon} />} onClick={() => window.print()} />
    </HStack>
  );
}
