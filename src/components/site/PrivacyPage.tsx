"use client";

import { LegalPage, type LegalSection } from "./LegalPage";
import { CONTACT_EMAIL, mailto } from "./links";

const SECTIONS: LegalSection[] = [
  {
    id: "who",
    title: "Who decides",
    body: (
      <>
        <p>When you order at a restaurant, that restaurant decides why your data is used. DineLoop stores and processes it for them.</p>
        <p>For restaurant accounts on this site, CraftLayer Studio, which makes DineLoop, decides.</p>
      </>
    ),
  },
  {
    id: "guests",
    title: "Guests",
    body: (
      <>
        <p>Every order stores the table, the time, the dishes and any note to the kitchen, the bill, the tip, and how it was paid.</p>
        <p>These are optional, and ordering works the same without them:</p>
        <ul>
          <li>Your mobile number and name, for stamps and coupons.</li>
          <li>Two separate choices, for bills and for offers. We store each answer with its time and the version of the notice you saw.</li>
          <li>An email address for a receipt. It is stored with the bill. DineLoop does not send receipts by email yet.</li>
          <li>A rating and a comment, which the restaurant can read.</li>
        </ul>
        <p>DineLoop never asks for a card number, a UPI PIN or a bank password.</p>
      </>
    ),
  },
  {
    id: "staff",
    title: "Restaurants and their staff",
    body: (
      <>
        <p>We store the name, email address and role of each person with an account, and a log of the changes they make.</p>
        <p>We store what an owner enters about the business: its name, address, phone, GSTIN, FSSAI licence number and UPI ID.</p>
        <p>Passwords go to the sign-in service. DineLoop does not store them.</p>
      </>
    ),
  },
  {
    id: "messages",
    title: "Messages",
    body: (
      <p>
        DineLoop does not send WhatsApp messages to real guests today. The demo only shows what one would look like. When sending starts, offers go only to
        people who ticked the offers box, and each one carries a link that stops them.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and similar",
    body: (
      <>
        <p>Guests get no DineLoop cookie. The browser tab remembers which table visit it belongs to until you close it.</p>
        <p>Staff get cookies that keep them signed in and remember which outlet they work in. There are no advertising trackers.</p>
      </>
    ),
  },
  {
    id: "where",
    title: "Where it is kept and who helps",
    body: (
      <>
        <ul>
          <li>Cloudflare runs the app and keeps request logs to run and protect it.</li>
          <li>Neon runs the database and the sign-in service, in Singapore.</li>
        </ul>
        <p>We do not sell personal data. A restaurant&apos;s customer list is never shown to another business.</p>
        <p>To stop repeated requests we count them per visitor. The address is stored only as a scrambled fingerprint.</p>
      </>
    ),
  },
  {
    id: "how-long",
    title: "How long",
    body: <p>Nothing is deleted automatically yet. Records stay until the restaurant or the person asks us to remove them.</p>,
  },
  {
    id: "choices",
    title: "See, correct, erase, stop",
    body: (
      <>
        <p>Ask the restaurant, or write to us, to see, correct or erase what is stored about you. Restaurants cannot erase a customer in the app yet, so we do it on request.</p>
        <p>You can change your answers about bills and offers on the table page during a visit. Staff can also record that you want offers to stop.</p>
        <p>
          Write to <a href={mailto("My personal data")}>{CONTACT_EMAIL}</a> with the restaurant and the number you gave there.
        </p>
      </>
    ),
  },
  {
    id: "demo",
    title: "The live demo",
    body: (
      <p>
        The demo is shared. Anyone can sign in as its owner and read what other visitors typed, so please do not enter a real phone number, name or email
        there.
      </p>
    ),
  },
];

export function PrivacyPage() {
  return <LegalPage title="Privacy" lead="What is stored when someone orders, signs in or tries the demo, and what you can ask us to do about it." sections={SECTIONS} />;
}
