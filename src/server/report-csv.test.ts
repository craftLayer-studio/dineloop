import { describe, expect, it } from "vitest";
import { csvCell, reportCsv } from "./report-csv";

describe("csvCell", () => {
  it.each(["=1+1", "+91", "-2", "@SUM(A1)", "\t=1", " =1"])("turns %j into text a spreadsheet will not run", (value) => {
    expect(csvCell(value).replace(/^"/, "").startsWith("'")).toBe(true);
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('Naan, "butter"')).toBe('"Naan, ""butter"""');
    expect(csvCell("Dal\nmakhani")).toBe('"Dal\nmakhani"');
    expect(csvCell("Dal makhani")).toBe("Dal makhani");
  });
});

describe("reportCsv", () => {
  it("writes totals, methods, dishes and days in rupees", () => {
    const csv = reportCsv({
      days: 7,
      daily: [{ date: "2026-12-28", collected: 46_050 }],
      collected: 46_050,
      paidBills: 1,
      averageBill: 46_050,
      gst: 2_193,
      tips: 0,
      discounts: 0,
      byMethod: [{ method: "upi", amount: 46_050, payments: 1 }],
      topDishes: [{ name: "=cmd()", qty: 2, sales: 43_857 }],
    });
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(lines[0]).toBe("Section,Name,Count,Amount (INR)");
    expect(lines).toContain("Total,Collected,1,460.50");
    expect(lines).toContain("Dish,'=cmd(),2,438.57");
    expect(lines).toContain("Day,2026-12-28,,460.50");
  });
});
