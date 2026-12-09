// ============================================================
// PAYMENTS — provider-agnostic gateway layer.
//
// HOW TO GO LIVE (full guide: PAYMENTS.md)
//   1. Pick a provider below (PayHere is the natural fit for LKR / SL cards).
//   2. Create your merchant account, drop keys into .env (see .env.example).
//   3. For real providers you need ONE tiny server endpoint (your Apps Script
//      project works — sample Code.gs snippet in PAYMENTS.md §4) that:
//        a) creates the payment hash/intent  (secrets never ship to browsers)
//        b) receives the gateway webhook     and flips the booking to "paid".
//   4. Flip the provider ON in getProviders() — the checkout UI upgrades itself.
//
// Until then, the SANDBOX provider gives you the full production UX
// (validation, 3-D Secure step, declines, receipts) with zero risk.
// ============================================================
import { PAYHERE, STRIPE } from "./config";
import { cardBrand, luhnCheck, randomToken, validCvc, validExpiry } from "./security";

/* ------------------------------ types ------------------------------ */
export interface Customer { name: string; email: string; phone: string; }

export interface PaymentRequest {
  amount: number;          // minor currency units are NOT used — LKR has no cents in PayHere
  currency: "LKR" | "USD";
  orderId: string;         // your booking/session reference (idempotency key)
  description: string;
  customer: Customer;
}

export interface CardDetails {
  holder: string;
  number: string;          // digits+spaces as typed — providers normalise
  expMonth: string;        // "MM"
  expYear: string;         // "YY"
  cvc: string;
}

export type PaymentStatus = "approved" | "declined" | "pending" | "requires_3ds";
export interface PaymentResult {
  ok: boolean;
  status: PaymentStatus;
  paymentId?: string;      // provider reference (receipt)
  message: string;         // user-safe sentence
  brand?: string;
  last4?: string;
}

export interface PaymentProvider {
  id: "sandbox" | "payhere" | "stripe";
  label: string;
  tagline: string;
  /** false → UI shows the method greyed-out with "not configured". */
  isConfigured(): boolean;
  requiresCard: boolean;
  pay(req: PaymentRequest, card?: CardDetails, onStep?: (step: string) => void): Promise<PaymentResult>;
}

/* --------------------- client-side pre-validation --------------------- */
export function validateCard(card: CardDetails): string | null {
  if (!card.holder.trim()) return "Enter the name on the card.";
  const digits = card.number.replace(/\D/g, "");
  if (!luhnCheck(digits)) return "This card number doesn't look right — double-check it.";
  if (!validExpiry(card.expMonth, card.expYear)) return "The expiry date is invalid or in the past.";
  if (!validCvc(card.cvc, cardBrand(digits))) return "The security code (CVC) is invalid.";
  return null;
}

/* ============================ SANDBOX ============================
 * Deterministic test gateway. Full UX, zero risk.
 * Test cards:
 *   4242 4242 4242 4242  → approved
 *   4000 0000 0000 3220  → approved after a 3-D Secure challenge step
 *   4000 0000 0000 0002  → declined (do_not_honor)
 *   4000 0000 0000 9995  → declined (insufficient funds)
 * Any other Luhn-valid number → approved. */
export const SANDBOX_TEST_CARDS = [
  { no: "4242 4242 4242 4242", outcome: "Approved instantly" },
  { no: "4000 0000 0000 3220", outcome: "3-D Secure challenge, then approved" },
  { no: "4000 0000 0000 0002", outcome: "Declined (do not honor)" },
  { no: "4000 0000 0000 9995", outcome: "Declined (insufficient funds)" },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const sandboxProvider: PaymentProvider = {
  id: "sandbox",
  label: "Card — Sandbox Gateway",
  tagline: "Full payment flow with test cards. No real money moves.",
  requiresCard: true,
  isConfigured: () => true,
  async pay(req, card, onStep) {
    const digits = (card?.number || "").replace(/\D/g, "");
    const brand = cardBrand(digits);
    const last4 = digits.slice(-4);
    const base = { brand, last4 };

    onStep?.("Encrypting card details (TLS)…");
    await sleep(650);
    onStep?.("Contacting issuing bank…");
    await sleep(750);

    if (digits === "4000000000003220") {
      onStep?.("3-D Secure verification — confirming with your bank…");
      await sleep(1300);
      onStep?.("3-D Secure passed. Capturing funds…");
      await sleep(500);
      return { ok: true, status: "approved", paymentId: "SBOX-3DS-" + randomToken(6).toUpperCase(), message: "Payment approved after 3-D Secure verification.", ...base };
    }
    if (digits === "4000000000000002")
      return { ok: false, status: "declined", message: "Your bank declined this payment. Try a different card.", ...base };
    if (digits === "4000000000009995")
      return { ok: false, status: "declined", message: "Insufficient funds on this card. Try another card or pay at the venue.", ...base };

    onStep?.("Capturing funds…");
    await sleep(600);
    return { ok: true, status: "approved", paymentId: "SBOX-" + randomToken(7).toUpperCase(), message: `Payment approved — ${req.currency} ${req.amount.toLocaleString()}`, ...base };
  },
};

/* ============================ PAYHERE ============================
 * Sri Lanka's gateway of choice — LKR, local cards, bank transfer, eZ Cash.
 * REAL flow (no card data ever touches our frontend):
 *   1. Frontend asks YOUR server for a checkout hash:
 *        hash = UPPERCASE(MD5(merchantId+orderId+amount+currency+UPPERCASE(MD5(secret))))
 *   2. Browser POSTs to https://sandbox.payhere.lk/pay/checkout (or /pay/checkout live)
 *      and PayHere hosts the card page — PCI scope stays with them.
 *   3. PayHere calls YOUR server webhook (action=paymentwebhook in Code.gs);
 *      the server verifies md5sig and marks the booking "paid".
 * That MD5 must run server-side — the secret can NEVER ship to the browser,
 * which is why pay() below intentionally refuses until a hashEndpoint exists. */
export interface PayHereConfig extends Partial<typeof PAYHERE> { hashEndpoint?: string }

export const payhereProvider = (cfg: PayHereConfig = PAYHERE): PaymentProvider => ({
  id: "payhere",
  label: "PayHere — LKR Online",
  tagline: "Sri Lankan cards, bank transfer & wallets. Hosted, PCI-DSS Level 1.",
  requiresCard: false, // hosted checkout — PayHere collects card data
  isConfigured: () => Boolean(cfg.merchantId && cfg.hashEndpoint),
  async pay(_req) {
    void _req;
    if (!cfg.merchantId || !cfg.hashEndpoint) {
      return {
        ok: false, status: "pending",
        message: "PayHere is not wired up yet. Add VITE_PAYHERE_MERCHANT_ID and the server hash endpoint — steps in PAYMENTS.md.",
      };
    }
    // --- attach point (PAYMENTS.md §3) ---
    // const { hash } = await fetch(cfg.hashEndpoint, { method: "POST", body: JSON.stringify(req) }).then(r => r.json());
    // autoSubmitPayHereForm({ merchant_id: cfg.merchantId, return_url, cancel_url, notify_url,
    //   order_id: req.orderId, items: req.description, amount: req.amount.toFixed(2),
    //   currency: req.currency, hash, first_name, last_name, email, phone, ... });
    return { ok: false, status: "pending", message: "PayHere handoff not implemented yet." };
  },
});

/* ============================ STRIPE ============================
 * REAL flow: server creates a PaymentIntent → confirm with Stripe.js
 * using ONLY the publishable key → webhook marks booking paid. */
export interface StripeConfig extends Partial<typeof STRIPE> { intentEndpoint?: string }

export const stripeProvider = (cfg: StripeConfig = STRIPE): PaymentProvider => ({
  id: "stripe",
  label: "Stripe — Cards & Wallets",
  tagline: "International cards, Apple Pay / Google Pay.",
  requiresCard: true,
  isConfigured: () => Boolean(cfg.publishableKey && cfg.intentEndpoint),
  async pay(_req) {
    void _req;
    if (!cfg.publishableKey || !cfg.intentEndpoint) {
      return {
        ok: false, status: "pending",
        message: "Stripe is not wired up yet. Add VITE_STRIPE_PK and the server intent endpoint — steps in PAYMENTS.md.",
      };
    }
    // --- attach point (PAYMENTS.md §5) ---
    return { ok: false, status: "pending", message: "Stripe handoff not implemented yet." };
  },
});

/* ------------------------------ registry ------------------------------ */
export function getProviders(): PaymentProvider[] {
  return [sandboxProvider, payhereProvider(), stripeProvider()];
}
export function getProvider(id: string): PaymentProvider {
  return getProviders().find((p) => p.id === id) ?? sandboxProvider;
}
