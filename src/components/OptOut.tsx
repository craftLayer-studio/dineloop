"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { postJson } from "@/lib/live";
import { Brand } from "./ui/Brand";

export function OptOut({ token }: { token: string }) {
  const [state, setState] = useState<{ done?: string; error?: string; busy?: boolean }>({});
  return (
    <VStack as="main" id="main" padding={4} hAlign="center" paddingBlock={10}>
      <Card padding={6} maxWidth={480}>
        <VStack gap={4}>
          <Brand />
          <Heading level={1}>Stop offers on WhatsApp</Heading>
          {state.done ? (
            <Banner
              status="success"
              title="Done"
              description={`${state.done} will not send you offers any more. Bill and order messages you asked for are not affected.`}
            />
          ) : (
            <>
              <Text>Tap the button to stop receiving offers and news from this restaurant. You can opt in again at your next visit.</Text>
              {state.error ? <Banner status="error" title={state.error} /> : null}
              <Button
                label="Stop offers"
                variant="primary"
                size="lg"
                isLoading={state.busy}
                onClick={async () => {
                  setState({ busy: true });
                  try {
                    const res = await postJson<{ restaurantName: string }>(`/api/u/${encodeURIComponent(token)}`);
                    setState({ done: res.restaurantName });
                  } catch (err) {
                    setState({ error: err instanceof Error ? err.message : "Something went wrong" });
                  }
                }}
              />
            </>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
