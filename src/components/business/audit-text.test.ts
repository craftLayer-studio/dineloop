import { describe, expect, it } from "vitest";
import { auditText } from "./audit-text";

const NAMES = { "tbl-1": "T4", "dal-makhani": "Dal Makhani", "mbr-1": "Asha" };

describe("auditText", () => {
  it("says how much a freed table left unpaid", () => {
    expect(auditText({ action: "table.closed", target: "T4", detail: { unpaid: 46_000 } })).toBe("freed table T4 with ₹460 unpaid");
    expect(auditText({ action: "table.closed", target: "T4", detail: { unpaid: 0 } })).toBe("freed table T4 with nothing owed");
  });

  it("names the table and amount of a confirmed payment", () => {
    const text = auditText({ action: "payment.confirmed", target: "tbl-1", detail: { share: 1, method: "cash", amount: 46_000 } }, NAMES);
    expect(text).toBe("confirmed ₹460 by Cash at table T4");
  });

  it("never shows a raw id when the thing is gone", () => {
    expect(auditText({ action: "team.removed", target: "mbr-9" }, NAMES)).toBe("removed someone from the team");
    expect(auditText({ action: "menu.dish_deleted", target: "x-91f" }, NAMES)).toBe("deleted a dish from the menu");
    expect(auditText({ action: "table.code_replaced", target: "tbl-9" }, NAMES)).toBe("replaced the code of a table");
  });

  it("uses names for ids it knows", () => {
    expect(auditText({ action: "menu.dish_sold_out", target: "dal-makhani" }, NAMES)).toBe("marked Dal Makhani sold out");
    expect(auditText({ action: "team.role_changed", target: "mbr-1", detail: { role: "manager" } }, NAMES)).toBe("changed Asha's access to manager");
  });

  it("lists which settings changed", () => {
    expect(auditText({ action: "settings.changed", detail: { fields: "taxPercent, upiVpa" } })).toBe("changed the GST percent and the UPI ID");
    expect(auditText({ action: "settings.changed" })).toBe("changed the bill settings");
  });

  it("counts one imported dish as one dish", () => {
    expect(auditText({ action: "menu.imported", detail: { dishes: 1, categories: 1 } })).toBe("added 1 dish from a price list");
  });

  it("still says something for an action it does not know", () => {
    expect(auditText({ action: "stock.count_saved" })).toBe("stock count saved");
  });
});
