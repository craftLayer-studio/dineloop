import { describe, expect, it } from "vitest";
import { navLinks } from "./nav";

const hrefs = (args: Parameters<typeof navLinks>[0]) => navLinks(args).map((l) => l.href);

describe("staff navigation", () => {
  it("shows the kitchen only its own screen", () => {
    expect(hrefs({ role: "kitchen", hasCampus: false, isDemo: false })).toEqual(["/kitchen"]);
  });

  it("shows campus screens only when the business runs a campus", () => {
    expect(hrefs({ role: "owner", hasCampus: false, isDemo: false })).not.toContain("/institution");
    expect(hrefs({ role: "owner", hasCampus: true, isDemo: true })).toContain("/institution");
  });

  it("keeps the plan and the activity log away from a waiter", () => {
    const links = hrefs({ role: "waiter", hasCampus: true, isDemo: false });
    expect(links).not.toContain("/owner/plan");
    expect(links).not.toContain("/owner/activity");
  });

  it("hides the business screens from an admin of one outlet", () => {
    const links = hrefs({ role: "admin", outletOnly: true, hasCampus: false, isDemo: false });
    expect(links).toContain("/owner/menu");
    expect(links).not.toContain("/owner/team");
    expect(links).not.toContain("/owner/setup");
  });

  it("leaves setup out of the shared demo", () => {
    expect(hrefs({ role: "owner", hasCampus: true, isDemo: true })).not.toContain("/owner/setup");
    expect(hrefs({ role: "owner", hasCampus: false, isDemo: false })).toContain("/owner/setup");
  });
});
