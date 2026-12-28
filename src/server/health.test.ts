import { expect, it } from "vitest";
import journal from "../../drizzle/meta/_journal.json";
import { GET } from "@/app/api/health/route";

it("reports a healthy database with every migration of this build", async () => {
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true, migrations: journal.entries.length });
});
