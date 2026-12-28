"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { BriefcaseIcon, BuildingStorefrontIcon, ReceiptPercentIcon, StarIcon } from "@heroicons/react/24/outline";
import type { BusinessView, OutletProfile } from "@/server/store";
import css from "./business/business.module.css";
import { send } from "./business/send";
import { Bento, Panel } from "./ui/Panel";
import app from "./ui/app.module.css";
import { useRun } from "./ui/useRun";

const LOCKED = "Locked in the shared demo.";

interface BillSettings {
  googleReviewUrl: string;
  taxPercent: number;
  upiVpa: string;
}

/** A titled form that saves on its own, so one wrong field never blocks the rest of the page. */
function FormPanel({
  title,
  lead,
  busy,
  icon,
  isLocked = false,
  onSave,
  children,
}: {
  title: string;
  lead: string;
  icon: ComponentProps<typeof Panel>["icon"];
  busy: boolean;
  isLocked?: boolean;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <Panel title={title} icon={icon} span={6}>
      <Text color="secondary" className={app.measure}>
        {isLocked ? `${lead} ${LOCKED}` : lead}
      </Text>
      <VStack
        as="form"
        gap={5}
        aria-label={title}
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <VStack className={css.fields}>{children}</VStack>
        {isLocked ? null : (
          <HStack>
            <Button type="submit" label="Save" aria-label={`Save: ${title}`} variant="primary" isLoading={busy} />
          </HStack>
        )}
      </VStack>
    </Panel>
  );
}

function BillForm({ saved, isDemo }: { saved: BillSettings; isDemo: boolean }) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [tax, setTax] = useState(String(saved.taxPercent));
  const [vpa, setVpa] = useState(saved.upiVpa);
  const save = () =>
    run(async () => {
      const taxPercent = Number(tax);
      if (tax.trim() === "" || !Number.isFinite(taxPercent)) throw new Error("GST percent must be a number");
      // Only what changed is sent, so the activity log names the right setting.
      const changes = {
        ...(taxPercent !== saved.taxPercent ? { taxPercent } : {}),
        ...(vpa.trim() !== saved.upiVpa ? { upiVpa: vpa.trim() } : {}),
      };
      if (Object.keys(changes).length === 0) throw new Error("Nothing has changed yet.");
      await send("PATCH", "/api/owner/settings", changes);
    }, "Saved. New bills use it.");
  return (
    <FormPanel title="Bill and payment" icon={ReceiptPercentIcon} lead="GST is added after discounts. Guests pay the UPI ID straight from their phone, and your staff confirm it arrived." busy={busy} onSave={() => void save()}>
      <TextInput label="GST percent" inputMode="decimal" description="Restaurants usually charge 5% without input tax credit. Ask your accountant." value={tax} onChange={setTax} />
      <TextInput
        label="UPI ID"
        placeholder="name@bank"
        description={isDemo ? "A placeholder. Never pay to it. Locked in the shared demo." : "Leave it empty to take cash and card at the counter only."}
        isDisabled={isDemo}
        value={vpa}
        onChange={setVpa}
      />
    </FormPanel>
  );
}

function ReviewForm({ saved, isDemo }: { saved: string; isDemo: boolean }) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [url, setUrl] = useState(saved);
  return (
    <FormPanel
      title="Google reviews"
      icon={StarIcon}
      lead="Guests can rate their visit after paying. Ratings of 1 to 3 stars also appear on your Today screen, so you can follow up."
      busy={busy}
      isLocked={isDemo}
      onSave={() => void run(() => send("PATCH", "/api/owner/settings", { googleReviewUrl: url.trim() || null }), "Review link saved.")}
    >
      <VStack className={css.fieldWide}>
        <TextInput
          label="Google review link"
          type="url"
          inputMode="url"
          isOptional
          placeholder="https://g.page/r/.../review"
          description="In Google Business Profile, open Ask for reviews and copy the link."
          isDisabled={isDemo}
          value={url}
          onChange={setUrl}
        />
      </VStack>
    </FormPanel>
  );
}

function OutletForm({ saved, isDemo }: { saved: OutletProfile; isDemo: boolean }) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [f, setF] = useState(saved);
  const field = (key: keyof OutletProfile) => ({ value: f[key], isDisabled: isDemo, onChange: (v: string) => setF((old) => ({ ...old, [key]: v })) });
  return (
    <FormPanel
      title="This outlet"
      icon={BuildingStorefrontIcon}
      lead="The name and address your guests see."
      busy={busy}
      isLocked={isDemo}
      onSave={() =>
        void run(
          () => send("PATCH", "/api/owner/outlet", { name: f.name, city: f.city, phone: f.phone, address: f.address, pinCode: f.pinCode, fssaiLicense: f.fssaiLicense }),
          "Outlet details saved.",
        )
      }
    >
      <TextInput label="Outlet name" isRequired {...field("name")} />
      <TextInput label="Phone" type="tel" inputMode="tel" isOptional {...field("phone")} />
      <VStack className={css.fieldWide}>
        <TextArea label="Address" rows={2} description="Needed before you can publish." {...field("address")} />
      </VStack>
      <TextInput label="City" isRequired {...field("city")} />
      <TextInput label="PIN code" inputMode="numeric" isOptional {...field("pinCode")} />
      <TextInput label="FSSAI licence number" inputMode="numeric" isOptional description="14 digits, from your licence." {...field("fssaiLicense")} />
    </FormPanel>
  );
}

function BusinessForm({ saved, isDemo }: { saved: BusinessView["organization"]; isDemo: boolean }) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [f, setF] = useState({ name: saved.name, legalName: saved.legalName, gstin: saved.gstin, phone: saved.phone });
  const field = (key: keyof typeof f) => ({ value: f[key], isDisabled: isDemo, onChange: (v: string) => setF((old) => ({ ...old, [key]: v })) });
  return (
    <FormPanel
      title="The business"
      icon={BriefcaseIcon}
      lead="Shared by all your outlets."
      busy={busy}
      isLocked={isDemo}
      onSave={() => void run(() => send("PATCH", "/api/owner/business", f), "Business details saved.")}
    >
      <TextInput label="Business name" isRequired {...field("name")} />
      <TextInput label="Business phone" type="tel" inputMode="tel" isOptional {...field("phone")} />
      <TextInput label="Legal name" isOptional description="As on your GST certificate." {...field("legalName")} />
      <TextInput label="GSTIN" isOptional description="15 characters." {...field("gstin")} />
    </FormPanel>
  );
}

export function SettingsForm({
  bill,
  outlet,
  business,
  isDemo,
}: {
  bill: BillSettings;
  outlet: OutletProfile;
  /** Only for people who may change the business. */
  business?: BusinessView["organization"];
  isDemo: boolean;
}) {
  return (
    <Bento>
      <OutletForm saved={outlet} isDemo={isDemo} />
      <BillForm saved={bill} isDemo={isDemo} />
      <ReviewForm saved={bill.googleReviewUrl} isDemo={isDemo} />
      {business ? <BusinessForm saved={business} isDemo={isDemo} /> : null}
    </Bento>
  );
}
