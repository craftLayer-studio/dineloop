"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/domain";
import css from "./business.module.css";
import { FormError } from "./FormError";
import { send } from "./send";

const CATEGORIES = Object.entries(BUSINESS_CATEGORIES).map(([value, label]) => ({ value, label }));

export function NewBusinessForm() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState<BusinessCategory>("restaurant");
  const [outletName, setOutletName] = useState("");
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const create = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { home } = await send<{ home: string }>("POST", "/api/app/businesses", {
        businessName,
        category,
        outletName: outletName.trim() || businessName,
        city,
      });
      router.push(home);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the business.");
      setBusy(false);
    }
  };

  return (
    <VStack
      as="form"
      gap={5}
      onSubmit={(e) => {
        e.preventDefault();
        void create();
      }}
    >
      <FormError message={error} />
      <VStack className={css.fields}>
        <VStack className={css.fieldWide}>
          <TextInput label="Business name" size="lg" isRequired autoComplete="organization" value={businessName} onChange={(v) => setBusinessName(v.slice(0, 80))} />
        </VStack>
        <Selector label="What do you run?" size="lg" value={category} onChange={(v) => v && setCategory(v as BusinessCategory)} options={CATEGORIES} />
        <TextInput label="City" size="lg" isRequired autoComplete="address-level2" value={city} onChange={(v) => setCity(v.slice(0, 60))} />
        <VStack className={css.fieldWide}>
          <TextInput
            label="Name of your first outlet"
            size="lg"
            isOptional
            description="The name guests see. Leave it empty to use the business name."
            value={outletName}
            onChange={(v) => setOutletName(v.slice(0, 80))}
          />
        </VStack>
      </VStack>
      <Button
        type="submit"
        label="Create and set up"
        variant="primary"
        size="lg"
        width="100%"
        isLoading={busy}
        isDisabled={businessName.trim().length < 2 || city.trim().length < 2}
      />
    </VStack>
  );
}
