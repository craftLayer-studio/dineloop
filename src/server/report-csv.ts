import { PAYMENT_METHOD_LABELS } from "@/domain";
import type { SalesReport } from "./store/reports";

/**
 * One CSV cell. Text that a spreadsheet would run as a formula (a dish named "=HYPERLINK(...)") gets a leading
 * apostrophe, which spreadsheets show as plain text.
 */
export function csvCell(value: string | number): string {
  if (typeof value === "number") return String(value);
  const text = /^\s*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const rupees = (paise: number) => (paise / 100).toFixed(2);

/** The sales report as a spreadsheet: one table, with the part of the report in the first column. No guest data. */
export function reportCsv(report: SalesReport): string {
  const rows: (string | number)[][] = [
    ["Section", "Name", "Count", "Amount (INR)"],
    ["Total", "Collected", report.byMethod.reduce((n, m) => n + m.payments, 0), rupees(report.collected)],
    ["Total", "Average paid bill", report.paidBills, rupees(report.averageBill)],
    ["Total", "GST on paid bills", report.paidBills, rupees(report.gst)],
    ["Total", "Tips on paid bills", report.paidBills, rupees(report.tips)],
    ["Total", "Discounts on paid bills", report.paidBills, rupees(report.discounts)],
    ...report.byMethod.map((m) => ["Payment method", PAYMENT_METHOD_LABELS[m.method], m.payments, rupees(m.amount)]),
    ...report.topDishes.map((d) => ["Dish", d.name, d.qty, rupees(d.sales)]),
    ...report.daily.map((d) => ["Day", d.date, "", rupees(d.collected)]),
  ];
  // The byte order mark makes Excel read the file as UTF-8, so dish names in Hindi survive.
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
