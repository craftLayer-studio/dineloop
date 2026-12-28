"use client";

import { TRIAL_DAYS } from "@/domain";
import { LegalPage, type LegalSection } from "./LegalPage";
import { CONTACT_EMAIL, mailto } from "./links";

const SECTIONS: LegalSection[] = [
  {
    id: "service",
    title: "The service",
    body: (
      <>
        <p>DineLoop is software for restaurants, made by CraftLayer Studio. It takes orders from a table, shows them to the kitchen and staff, and works out the bill.</p>
        <p>The restaurant sells the food and serves the guest. We are not part of that sale.</p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <>
        <p>Give accurate details and keep your password to yourself. Give each person their own sign-in with the role they need.</p>
        <p>You are responsible for what your team does with their access. Remove people when they leave.</p>
      </>
    ),
  },
  {
    id: "trial",
    title: "Trial and plans",
    body: (
      <>
        <p>
          A new account gets {TRIAL_DAYS} days of the Growth plan without payment details. When the trial ends, guests can still order and your data stays.
          Loyalty and campaigns pause.
        </p>
        <p>Plans cannot be bought online yet. A paid plan starts only after we have agreed it with you in writing. Prices on this site are before GST.</p>
      </>
    ),
  },
  {
    id: "payments",
    title: "Guest payments",
    body: (
      <>
        <p>Guests pay your UPI ID or your counter. The money does not pass through DineLoop, and we take no commission.</p>
        <p>Your staff confirm that each payment arrived. Check your bank or UPI app before you confirm one. We cannot see whether the money reached you.</p>
      </>
    ),
  },
  {
    id: "yours",
    title: "What stays your job",
    body: (
      <ul>
        <li>Correct prices, GST percent, veg marks and allergen information.</li>
        <li>Licences, tax invoices and returns. A DineLoop bill is a working bill, so check with your accountant whether it meets your invoice rules.</li>
        <li>Telling your guests how you use their data, and respecting what they chose.</li>
      </ul>
    ),
  },
  {
    id: "fair-use",
    title: "Fair use",
    body: <p>Do not use DineLoop to break the law, to reach data that is not yours, to overload the service, or to message people who did not agree to it.</p>,
  },
  {
    id: "availability",
    title: "Availability",
    body: <p>We do not promise a level of uptime yet. Keep a way to take orders by hand, as you would for a power cut.</p>,
  },
  {
    id: "demo",
    title: "The live demo",
    body: (
      <p>
        The demo restaurant and campus are made up. Payments and messages there are simulated. Do not send real money to the demo UPI ID and do not enter
        personal data. It can be reset at any time.
      </p>
    ),
  },
  {
    id: "ending",
    title: "Ending",
    body: (
      <p>
        You can stop at any time. Write to <a href={mailto("Close my account")}>{CONTACT_EMAIL}</a> if you want your business and its data removed.
      </p>
    ),
  },
];

export function TermsPage() {
  return <LegalPage title="Terms of service" lead="What you can expect from DineLoop, and what stays with the restaurant." sections={SECTIONS} />;
}
