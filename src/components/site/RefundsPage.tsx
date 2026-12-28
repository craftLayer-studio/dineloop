"use client";

import { LegalPage, type LegalSection } from "./LegalPage";
import { CONTACT_EMAIL, mailto } from "./links";

const SECTIONS: LegalSection[] = [
  {
    id: "meal",
    title: "A meal you paid for",
    body: (
      <>
        <p>You paid the restaurant directly, by UPI, card or cash. DineLoop never held the money, so only the restaurant can return it.</p>
        <p>Ask them at the table or call them. If a UPI payment left your account and the restaurant did not receive it, your bank or UPI app can trace it.</p>
      </>
    ),
  },
  {
    id: "trial",
    title: "The free trial",
    body: <p>The trial takes no payment details. There is nothing to cancel and nothing to refund. If you do nothing, you are not charged.</p>,
  },
  {
    id: "plan",
    title: "A paid plan",
    body: (
      <>
        <p>Plans cannot be bought online yet, and nothing renews by itself. We agree each plan with you in writing, including the price, the period and what happens if you stop early.</p>
        <p>If you paid us by mistake or were charged twice, write to us and we will sort it out with you.</p>
      </>
    ),
  },
  {
    id: "stop",
    title: "Stopping",
    body: (
      <>
        <p>
          Write to <a href={mailto("Stop my plan")}>{CONTACT_EMAIL}</a> from the email address of an owner. Tell us whether to keep your data or remove it.
        </p>
        <p>Without a plan, guests can still order and your data stays. Loyalty and campaigns pause.</p>
      </>
    ),
  },
  {
    id: "demo",
    title: "The live demo",
    body: <p>Payments in the demo are simulated and the demo UPI ID is not real. Please do not send money to it.</p>,
  },
];

export function RefundsPage() {
  return <LegalPage title="Refunds and cancellation" lead="Two different things: money a guest paid a restaurant, and money a restaurant pays us." sections={SECTIONS} />;
}
