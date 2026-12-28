/**
 * End-to-end check against a running site: two new businesses work at the same time and neither can reach the other.
 *
 * Usage: node scripts/e2e.mjs BASE_URL            (staging or a local server, never the live site)
 *        E2E_DATABASE_URL=... node scripts/e2e.mjs BASE_URL
 *
 * Each run signs up new accounts at example.com and leaves its two businesses behind in that database. The database
 * URL is only used to read the email code of the invited waiter; without it that part is skipped. One line per
 * check, exit code 1 when any fails. E2E_SESSION_FILE=path keeps the first owner's sign-in for scripts/shoot.py.
 */
import dns from "node:dns";
import net from "node:net";
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

const LIVE_HOST = "dineloop.craftlayer.store";
const TIMEOUT_MS = 30_000;
const MAX_WAIT_S = 20;

const base = process.argv[2] && new URL(process.argv[2]);
if (!base) throw new Error("Usage: node scripts/e2e.mjs BASE_URL");
if (base.hostname === LIVE_HOST) throw new Error("This test creates businesses, so it never runs against the live site.");

const run = randomBytes(3).toString("hex");
const password = randomBytes(18).toString("base64url");
let passed = 0;
let failed = 0;
const times = [];

function check(name, ok, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !detail ? "" : `: ${detail}`}`);
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const NOT_SENT = new Set(["UND_ERR_CONNECT_TIMEOUT", "ECONNREFUSED", "ENETUNREACH", "EAI_AGAIN", "ENOTFOUND"]);

const MAX_AT_ONCE = 6;
const queue = [];
let running = 0;

/** At most a handful of requests at once, as from one browser, so connections are reused. */
async function send(path, options) {
  if (running >= MAX_AT_ONCE) await new Promise((next) => queue.push(next));
  running++;
  try {
    return await attempt(path, options);
  } finally {
    running--;
    queue.shift()?.();
  }
}

/** Fetch, trying again only when the request never left this machine, so nothing is ever sent twice. */
async function attempt(path, options, triesLeft = 5) {
  const start = Date.now();
  try {
    const res = await fetch(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS), ...options });
    times.push(Date.now() - start);
    return res;
  } catch (err) {
    const code = err instanceof Error ? (err.cause?.code ?? err.cause?.errors?.[0]?.code ?? err.name) : String(err);
    if (NOT_SENT.has(code) && triesLeft > 1) return attempt(path, options, triesLeft - 1);
    throw new Error(`${options.method} ${path.replace(/[A-Za-z0-9_-]{16,}/g, "…")} got no answer: ${code}`);
  }
}

/** One browser: its own cookies, and the Origin header a real page sends. */
class Browser {
  cookies = new Map();

  constructor(cookies = []) {
    this.cookies = new Map(cookies);
  }

  async request(method, path, body, isRetry = false) {
    const res = await send(path, {
      method,
      headers: {
        Origin: base.origin,
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(";");
      const at = pair.indexOf("=");
      const isGone = attributes.some((a) => /^\s*max-age=0\s*$/i.test(a)) || pair.length === at + 1;
      if (isGone) this.cookies.delete(pair.slice(0, at));
      else this.cookies.set(pair.slice(0, at), pair.slice(at + 1));
    }
    const text = await res.text();
    if (res.status === 429 && !isRetry) {
      const wait = Number(res.headers.get("retry-after") ?? /in (\d+) s/.exec(text)?.[1] ?? 10);
      if (wait <= MAX_WAIT_S) {
        console.log(`     waiting ${wait} s for the rate limit of ${path.split("?")[0].replace(/[A-Za-z0-9_-]{16,}/, "…")}`);
        await sleep(wait * 1000 + 250);
        return this.request(method, path, body, true);
      }
    }
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    return { status: res.status, text, json, location: res.headers.get("location") ?? "" };
  }

  /** A step that must work for the rest to make sense. */
  async must(method, path, body) {
    const res = await this.request(method, path, body);
    if (res.status !== 200) throw new Error(`${method} ${path.replace(/[A-Za-z0-9_-]{16,}/g, "…")} answered ${res.status} ${res.text.slice(0, 160)}`);
    return res.json ?? res.text;
  }
}

async function signUp(name) {
  const browser = new Browser();
  const email = `e2e-${run}-${name.toLowerCase()}@example.com`;
  await browser.must("POST", "/api/auth/sign-up/email", { email, password, name: `${name} ${run}` });
  return { browser, email };
}

/** Sign up, set up an outlet and serve one table up to the point where the guest says "I paid". */
async function openBusiness(name, dish, price) {
  const { browser: owner, email } = await signUp(name);
  const mark = `${name}-${run}`;
  await owner.must("POST", "/api/app/businesses", { businessName: `${mark} Foods`, category: "cafe", outletName: `${mark} Cafe`, city: "Pune" });

  const early = await owner.request("POST", "/api/owner/outlet", { status: "published" });
  check(`${name}: an empty outlet cannot open`, early.status === 409, `${early.status} ${early.text.slice(0, 120)}`);

  await owner.must("POST", "/api/owner/menu/import", { text: `Mains, ${dish} ${run}, ${price}, veg\nDrinks, Chai ${run}, 20, veg` });
  for (const label of ["T1", "T2"]) await owner.must("POST", "/api/owner/tables", { label, seats: 4 });
  const upi = `${name.toLowerCase()}.${run}@okaxis`;
  await owner.must("PATCH", "/api/owner/settings", { upiVpa: upi, taxPercent: 5 });
  await owner.must("PATCH", "/api/owner/outlet", { name: `${mark} Cafe`, city: "Pune", address: "12 MG Road", pinCode: "411001" });

  const { menu } = await owner.must("GET", "/api/owner/menu");
  const item = menu.items.find((i) => i.name.startsWith(dish));
  const sheet = await owner.must("GET", "/owner/qr");
  const tokens = [...new Set([...sheet.matchAll(/\/t\/([A-Za-z0-9_-]{10,})/g)].map((m) => m[1]))];
  const stranger = new Browser();
  const closed = await stranger.request("POST", `/api/t/${tokens[0]}/join`);
  check(`${name}: guests cannot use a draft outlet`, closed.status === 403, String(closed.status));
  await owner.must("POST", "/api/owner/outlet", { status: "published" });

  const cart = [{ itemId: item.id, variantId: item.variants[0].id, qty: 2 }];
  const visits = [];
  for (const token of tokens) {
    const guest = new Browser();
    const { sessionId } = await guest.must("POST", `/api/t/${token}/join`);
    const order = await guest.must("POST", `/api/t/${token}/orders`, { sessionId, cart });
    visits.push({ guest, token, sessionId, order, tableId: order.tableId });
  }
  const [paying, waiting] = visits;
  await waiting.guest.must("POST", `/api/t/${waiting.token}/requests`, { sessionId: waiting.sessionId, kind: "waiter" });
  const { openRequests, restaurant } = await owner.must("GET", "/api/staff");

  for (const to of ["confirmed", "cooking", "ready", "served"]) await owner.must("POST", `/api/orders/${paying.order.id}/status`, { to });
  const bill = await paying.guest.must("POST", `/api/t/${paying.token}/bill`, { sessionId: paying.sessionId, tipPercent: 0, splitCount: 1 });
  const { amount } = bill.parts[0];
  check(`${name}: the bill is two ${dish} plus 5% GST`, amount === price * 2 * 100 * 1.05, String(amount));

  const pay = (sum) => paying.guest.request("POST", `/api/t/${paying.token}/bill/pay`, { sessionId: paying.sessionId, partIndex: 0, amount: sum, method: "upi" });
  const wrong = await pay(amount - 100);
  check(`${name}: a wrong amount is refused`, wrong.status === 409, `${wrong.status} ${wrong.text.slice(0, 120)}`);
  const claim = await pay(amount);
  check(`${name}: the guest's tap is a claim, not a payment`, claim.status === 200 && !!claim.json.parts[0].claimed && !claim.json.parts[0].payment, claim.text.slice(0, 160));

  const team = await owner.must("GET", "/owner/team");
  const memberId = /members\\?":\[\{\\?"id\\?":\\?"([^"\\]+)/.exec(team)?.[1];
  return { name, mark, email, owner, upi, item, categoryId: item.categoryId, restaurantId: restaurant.id, requestId: openRequests[0]?.id, memberId, paying, waiting, amount };
}

/** Confirm the claimed payment and read it back in the report. */
async function finishBusiness(b) {
  const { owner, paying, amount } = b;
  const floor = (view) => view.floor.find((t) => t.table.id === paying.tableId);
  const before = floor(await owner.must("GET", "/api/staff"));
  check(`${b.name}: staff see the payment as not confirmed`, before.unpaidShares?.[0]?.claimed === "upi", JSON.stringify(before).slice(0, 200));
  const early = await owner.must("GET", "/api/owner/reports?days=7");
  check(`${b.name}: an unconfirmed payment is not in the report`, /Total,Collected,0,0\.00/.test(early), early.split("\r\n")[1]);
  const path = `/api/staff/tables/${paying.tableId}/payments`;
  const share = { action: "confirm", sessionId: paying.sessionId, partIndex: 0, method: "upi" };
  const wrong = await owner.request("POST", path, { ...share, amount: amount + 100 });
  check(`${b.name}: staff cannot confirm a different amount`, wrong.status === 409, String(wrong.status));
  await owner.must("POST", path, { ...share, amount });
  const after = floor(await owner.must("GET", "/api/staff"));
  check(`${b.name}: the table is free after payment`, after.state === "free" && !after.sessionId, after.state);
  const again = await owner.request("POST", path, { ...share, amount });
  check(`${b.name}: a second confirmation is refused`, again.status === 409, String(again.status));
  const report = await owner.must("GET", "/api/owner/reports?days=7");
  check(`${b.name}: the report shows the money once`, report.includes(`Total,Collected,1,${(amount / 100).toFixed(2)}`), report.split("\r\n")[1]);
  const activity = await owner.must("GET", "/owner/activity");
  check(`${b.name}: the activity log has the payment`, activity.includes("confirmed ₹"), "no confirmed payment");
}

/** Everything `a` could try with ids that belong to `b`. */
async function attack(a, b) {
  const cook = { to: "cancelled" };
  const share = { sessionId: b.paying.sessionId, partIndex: 0 };
  const table = `/api/staff/tables/${b.paying.tableId}`;
  const dish = { name: "Stolen", description: "", categoryId: a.categoryId, veg: true, spice: 0, station: a.item.station, prepMinutes: 5, allergens: [], variants: [{ name: "Regular", price: 100 }] };
  const tries = [
    ["open the outlet", "POST", "/api/app/workspace", { outletId: b.restaurantId }],
    ["cancel an order", "POST", `/api/orders/${b.waiting.order.id}/status`, cook],
    ["cook an order line", "POST", `/api/orders/${b.waiting.order.id}/items/1/status`, { to: "cooking" }],
    ["answer a request", "POST", `/api/requests/${b.requestId}/resolve`],
    ["confirm a payment", "POST", `${table}/payments`, { action: "confirm", method: "upi", amount: b.amount, ...share }],
    ["refuse a payment", "POST", `${table}/payments`, { action: "reject", ...share }],
    ["make a bill", "POST", `/api/staff/tables/${b.waiting.tableId}/bill`, { sessionId: b.waiting.sessionId }],
    ["free a table", "POST", `${table}/close`, { sessionId: b.paying.sessionId }],
    ["remove a table", "DELETE", `/api/owner/tables/${b.waiting.tableId}`],
    ["replace a code", "POST", `/api/owner/tables/${b.waiting.tableId}/rotate`],
    ["mark a dish sold out", "PATCH", `/api/owner/menu/items/${b.item.id}`, { available: false }],
    ["change a dish", "PUT", `/api/owner/menu/items/${b.item.id}`, dish],
    ["delete a dish", "DELETE", `/api/owner/menu/items/${b.item.id}`],
    ["rename a category", "PATCH", `/api/owner/menu/categories/${b.categoryId}`, { name: "Stolen" }],
    ["delete a category", "DELETE", `/api/owner/menu/categories/${b.categoryId}`],
    ["change a member", "PATCH", `/api/owner/team/members/${b.memberId}`, { role: "waiter" }],
    ["remove a member", "DELETE", `/api/owner/team/members/${b.memberId}`],
    ["invite into the outlet", "POST", "/api/owner/team/invitations", { email: `x-${run}@example.com`, role: "waiter", restaurantId: b.restaurantId }],
  ];
  const label = `${a.name} against ${b.name}`;
  await Promise.all(
    tries.map(async ([what, method, path, body]) => {
      const res = await a.owner.request(method, path, body);
      check(`${label}: cannot ${what}`, (res.status === 403 || res.status === 404) && !res.text.includes(b.mark), `${res.status} ${res.text.slice(0, 120)}`);
    }),
  );

  const secrets = [b.mark, b.email, b.upi, b.paying.token, b.waiting.token, b.paying.order.id, b.restaurantId];
  const screens = ["/api/staff", "/api/owner", "/api/owner/menu", "/api/owner/customers", "/api/owner/loyalty", "/app", "/owner", "/owner/menu", "/owner/qr", "/owner/team", "/owner/outlets", "/owner/activity", "/owner/reports", "/owner/settings"];
  const leaks = await Promise.all(
    screens.map(async (path) => {
      const { status, text } = await a.owner.request("GET", path);
      return status === 200 && !secrets.some((x) => text.includes(x)) ? [] : [`${path} ${status}`];
    }),
  );
  check(`${label}: ${screens.length} screens and feeds show nothing of it`, leaks.flat().length === 0, leaks.flat().join(", "));

  const forged = new Browser([...a.owner.cookies].map(([k, v]) => [k, k.endsWith("dl_workspace") ? b.restaurantId : v]));
  const forgedFloor = await forged.request("GET", "/api/staff");
  check(`${label}: a forged workspace cookie opens nothing`, [401, 403, 404].includes(forgedFloor.status) && !forgedFloor.text.includes(b.mark), String(forgedFloor.status));

  const { guest, token, sessionId } = a.paying;
  const spied = await guest.request("GET", `/api/t/${token}?session=${b.paying.sessionId}`);
  check(`${label}: a guest cannot read a visit of the other`, [403, 404].includes(spied.status) && !spied.text.includes(b.mark), String(spied.status));
  const mixed = await guest.request("POST", `/api/t/${b.waiting.token}/orders`, { sessionId, cart: [{ itemId: a.item.id, variantId: a.item.variants[0].id, qty: 1 }] });
  check(`${label}: a guest cannot order at the other with this visit`, mixed.status >= 400 && mixed.status < 500, String(mixed.status));
  const own = await guest.must("GET", `/api/t/${token}?session=${sessionId}`);
  check(`${label}: a guest sees only their own restaurant`, JSON.stringify(own).includes(a.mark) && !JSON.stringify(own).includes(b.mark));
}

/** After the attack: still everything as its owner left it. */
async function unharmed(b) {
  const [{ menu }, view, team] = await Promise.all([b.owner.must("GET", "/api/owner/menu"), b.owner.must("GET", "/api/staff"), b.owner.must("GET", "/owner/team")]);
  const dish = menu.items.find((i) => i.id === b.item.id);
  const order = view.activeOrders.find((o) => o.id === b.waiting.order.id);
  const ok =
    dish?.name === b.item.name && dish.available === true && order?.status === "placed" && view.floor.length === 2 && view.openRequests.some((r) => r.id === b.requestId) && team.includes(b.email) && !team.includes(`x-${run}@example.com`);
  check(`${b.name}: dish, order, tables, request and team are unchanged`, ok, JSON.stringify({ dish: dish?.name, order: order?.status, tables: view.floor.length }));
}

/** The code just sent to a test account. The table holds only its SHA-256, so try all six-digit codes. */
async function readCode(email) {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.E2E_DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query(`select value from neon_auth.verification where identifier like $1 order by "createdAt" desc limit 1`, [`%${email}`]);
    const [hash] = (rows[0]?.value ?? "").split(":");
    for (let n = 0; n < 1_000_000; n++) {
      const code = String(n).padStart(6, "0");
      if (createHash("sha256").update(code).digest("base64url") === hash) return code;
    }
    throw new Error("The email code was not found in the database.");
  } finally {
    await client.end();
  }
}

async function waiterJoins(a, b) {
  const email = `e2e-${run}-waiter@example.com`;
  const { id, link } = await a.owner.must("POST", "/api/owner/team/invitations", { email, role: "waiter" });
  const invitation = `/api/app/invitations/${link.split("/").pop()}`;
  const thief = await b.owner.request("POST", invitation, {});
  check("invitation: another account cannot use it", thief.status === 403, String(thief.status));
  const foreign = await b.owner.request("DELETE", `/api/owner/team/invitations/${id}`);
  check("invitation: another business cannot cancel it", foreign.status === 404, String(foreign.status));
  if (!process.env.E2E_DATABASE_URL) {
    console.log("skipped the waiter joining: set E2E_DATABASE_URL to read the email code");
    return;
  }
  const { browser: waiter } = await signUp("Waiter");
  const first = await waiter.must("POST", invitation, {});
  check("invitation: a new account is asked for the email code", first.needsCode === true, JSON.stringify(first));
  const code = await readCode(email);
  const wrong = await waiter.request("POST", invitation, { code: code === "000000" ? "111111" : "000000" });
  check("invitation: a wrong code is refused", wrong.status === 400, `${wrong.status} ${wrong.text.slice(0, 120)}`);
  const joined = await waiter.request("POST", invitation, { code });
  check("invitation: the right code opens the floor screen", joined.json?.home === "/staff", `${joined.status} ${joined.text.slice(0, 120)}`);
  const reused = await waiter.request("POST", invitation, {});
  check("invitation: it works once", reused.status === 404, String(reused.status));

  const floor = await waiter.request("GET", "/api/staff");
  check("waiter: sees the floor of their outlet", floor.status === 200 && floor.json.restaurant.id === a.restaurantId, String(floor.status));
  const confirmed = await waiter.request("POST", `/api/orders/${a.waiting.order.id}/status`, { to: "confirmed" });
  check("waiter: can confirm an order", confirmed.status === 200, `${confirmed.status} ${confirmed.text.slice(0, 120)}`);
  const closed = ["/owner/team", "/owner/plan", "/owner/reports", "/owner/activity", "/owner/settings", "/owner"].map(async (path) => {
    const page = await waiter.request("GET", path);
    check(`waiter: cannot open ${path}`, page.status === 307 && page.location.includes("denied"), `${page.status} ${page.location}`);
  });
  const refused = [
    ["GET", "/api/owner/reports?days=7"],
    ["POST", "/api/owner/team/invitations", { email: `y-${run}@example.com`, role: "waiter" }],
    ["PATCH", "/api/owner/settings", { upiVpa: "waiter@okaxis" }],
    ["PATCH", `/api/owner/menu/items/${a.item.id}`, { available: false }],
    ["POST", "/api/owner/outlet", { status: "draft" }],
  ];
  const denied = refused.map(async ([method, path, body]) => {
    const res = await waiter.request(method, path, body);
    check(`waiter: ${method} ${path.split("?")[0].replace(a.item.id, "…")} is refused`, res.status === 403, String(res.status));
  });
  await Promise.all([...closed, ...denied]);
}

/** The shared demo: what a visitor sees of it, without changing it. */
async function demoState() {
  const visitor = new Browser();
  const phone = "+919800000001";
  const { demoCode } = await visitor.must("POST", "/api/auth/otp", { phone });
  await visitor.must("POST", "/api/auth/verify", { phone, code: demoCode });
  const [{ restaurant, floor }, { menu }] = await Promise.all([visitor.must("GET", "/api/staff"), visitor.must("GET", "/api/owner/menu")]);
  return JSON.stringify({ restaurant, tables: floor.map((t) => t.table.id), dishes: menu.items.map((i) => [i.id, i.available]) });
}

async function main() {
  const began = Date.now();
  const health = await new Browser().request("GET", "/api/health");
  check("health: the database has the migrations of this build", health.status === 200, health.text.slice(0, 120));
  const anonymous = await new Browser().request("GET", "/api/staff");
  check("a visitor without a session gets 401", anonymous.status === 401, String(anonymous.status));
  const crossSite = await send("/api/demo/reset", { method: "POST", headers: { Origin: "https://evil.example" } });
  check("a write from another website is refused", crossSite.status === 403, String(crossSite.status));

  const [demoBefore, a, b] = await Promise.all([demoState(), openBusiness("Asha", "Misal", 90), openBusiness("Ravi", "Thali", 200)]);
  await Promise.all([attack(a, b), attack(b, a)]);
  await Promise.all([unharmed(a), unharmed(b)]);
  await Promise.all([finishBusiness(a), finishBusiness(b), waiterJoins(a, b)]);
  if (process.env.E2E_SESSION_FILE) writeFileSync(process.env.E2E_SESSION_FILE, JSON.stringify(Object.fromEntries(a.owner.cookies)), { mode: 0o600 });
  check("the shared demo is unchanged", (await demoState()) === demoBefore);

  const sorted = times.toSorted((x, y) => x - y);
  const at = (share) => sorted[Math.floor((sorted.length - 1) * share)];
  console.log(`\n${times.length} requests, first byte: median ${at(0.5)} ms, 95% under ${at(0.95)} ms, slowest ${at(1)} ms`);
  console.log(`${passed} passed, ${failed} failed in ${Math.round((Date.now() - began) / 1000)} s`);
}

try {
  await main();
} catch (err) {
  failed++;
  console.error(`FAIL stopped early: ${err instanceof Error ? err.message : err}`);
}
process.exitCode = failed > 0 ? 1 : 0;
