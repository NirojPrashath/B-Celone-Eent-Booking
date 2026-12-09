// ============================================================
// B-CEYLON NEXT — central configuration (single source of truth)
// Everything environment-specific lives HERE (or in .env), nowhere else.
// ============================================================

// ---------- Live backend (Google Apps Script Web App) ----------
// Leave SHEET_API = '' to run in DEMO mode (bookings stay on this device).
export const SHEET_API: string =
  (import.meta.env.VITE_SHEET_API as string | undefined) ??
  "https://script.google.com/macros/s/AKfycbx4sjtizA3vngzIlnsivFtBuC6bogF1uIWrtkKqtj3kQ-dbSA8JDWUD5PY9oePmev1L/exec";

// Shared secret sent with each write request.
// SECURITY NOTE: anything shipped to the browser can be read by a determined
// user — treat this key as lightweight abuse-deterrence, NOT real protection.
// Real enforcement (inventory checks, rate limits, payment webhooks) must live
// in Code.gs on the server. Never commit a high-value secret here.
export const SHEET_KEY: string =
  (import.meta.env.VITE_SHEET_KEY as string | undefined) ??
  "https://script.google.com/macros/s/AKfycbx4sjtizA3vngzIlnsivFtBuC6bogF1uIWrtkKqtj3kQ-dbSA8JDWUD5PY9oePmev1L/exec";

export const SHEET_CAT: Record<string, "normal" | "vip" | "vvip"> = {
  "Phase One": "normal",
  "At Gate": "normal",
  VIP: "vip",
  "Royal Access": "vvip",
};

// ---------- Merch / contact ----------
export const WA_NUMBER = "94701742032"; // B-Ceylon reservations WhatsApp
export const ORG_EMAIL = "bceylonentertainment@gmail.com";

// ---------- Event ----------
export const NEXT_EVENT = new Date("2026-12-31T19:00:00+05:30"); // Vol. 2 — NYE

export const EVENT = {
  name: "B-CEYLON VOL. 2",
  venue: "Secret Venue • Badulla, Sri Lanka",
  date: "31 December 2026",
  time: "7:00 PM",
  gates: "6:30 PM",
  calendarStart: "20261231T133000Z",
  calendarEnd: "20261231T170000Z",
  instructions:
    "Bring your ticket QR code and a valid ID (21+). Entry opens 6:30 PM. BYOB. Follow venue/security instructions on arrival.",
};

export type TierKey = "Phase One" | "At Gate" | "VIP" | "Royal Access";
export interface Tier {
  category: "Standard" | "Economy" | "Premium" | "VIP";
  price: number;
  section: string;
  desc: string;
  perks: string[];
}
export const TIERS: Record<TierKey, Tier> = {
  "Phase One": {
    category: "Standard", price: 3000, section: "Main Floor",
    desc: "Early-bird tier • Rs. 1,500 redeemable at the bar",
    perks: ["Rs. 1,500 bar redeemable", "Main floor access", "Instant QR ticket"],
  },
  "At Gate": {
    category: "Economy", price: 3500, section: "Main Floor",
    desc: "Entrance rate • Rs. 1,500 redeemable at the bar",
    perks: ["Rs. 1,500 bar redeemable", "Main floor access", "Instant QR ticket"],
  },
  VIP: {
    category: "Premium", price: 35000, section: "VIP Deck",
    desc: "VIP deck + seating • up to Rs. 10,000 redeemable",
    perks: ["Elevated VIP deck", "Reserved seating", "Up to Rs. 10,000 redeemable", "Fast-lane entry"],
  },
  "Royal Access": {
    category: "VIP", price: 50000, section: "Royal Deck",
    desc: "Royal deck • priority entry • meet the DJs",
    perks: ["Royal deck lounge", "Priority entry", "Meet the DJs", "Complimentary welcome drink"],
  },
};

// ---------- Money ----------
export const CURRENCY = "LKR";
export const SERVICE_FEE_RATE = 0.02;
export const MAX_QTY_ONLINE = 10;
export const money = (n: number) => "Rs. " + Number(n).toLocaleString("en-LK");

// ---------- Security policy knobs ----------
export const SEC = {
  requireAuthToBook: true,        // checkout requires a signed-in account
  sessionHours: 2,                // sliding session length
  sessionHoursRemembered: 24 * 14,// "remember me" session length
  pwMinLength: 8,
  pwKdfRounds: 60_000,            // iterated SHA-256 rounds (client-side demo KDF)
  loginMaxAttempts: 5,            // …within the window → lockout
  loginLockMinutes: 5,
  bookingCooldownSeconds: 20,     // min seconds between booking attempts
  paymentMaxDeclines: 3,          // card declines before a short cooldown
  paymentCooldownSeconds: 60,
  draftTtlMinutes: 30,            // checkout draft expiry
} as const;

// Local integrity salt for tamper-detection of on-device records
// (obfuscation-grade only — validated server-side in production).
export const LOCAL_SALT = "bcy::v3::local-integrity::9f4e2a";

// Payment gateway keys — fill via .env (see .env.example + PAYMENTS.md)
export const PAYHERE = {
  merchantId: (import.meta.env.VITE_PAYHERE_MERCHANT_ID as string | undefined) ?? "",
  merchantSecret: "", // NEVER put the real secret in the browser — hash server-side (PAYMENTS.md §2)
  sandbox: true,
};
export const STRIPE = {
  publishableKey: (import.meta.env.VITE_STRIPE_PK as string | undefined) ?? "",
};

// ---------- Gallery ----------
export const GALLERY: { src: string; cap: string }[] = [
  { src: "/photos/poster-main.jpg", cap: "Official Poster" },
  { src: "/photos/hero-crowd.jpg", cap: "Crowd Going Wild" },
  { src: "/photos/djs-duo.jpg", cap: "B2B Set" },
  { src: "/photos/dj-led.jpg", cap: "LED Wall Set" },
  { src: "/photos/team.jpg", cap: "The Crew" },
  { src: "/photos/dj-mic.jpg", cap: "MC Moment" },
  { src: "/photos/crowd-blue.jpg", cap: "Hands in the Air" },
  { src: "/photos/decks-close.jpg", cap: "On the Decks" },
  { src: "/photos/decks-hands.jpg", cap: "Hands on Decks" },
  { src: "/photos/poster-main.jpg", cap: "Vol. 2 — Next Chapter" },
];

// Sanity checks — loud console warnings, never crashes.
(function assertConfig() {
  if (!SHEET_API) console.warn("[B-Ceylon] DEMO mode — bookings stay on this device. Set VITE_SHEET_API to go live.");
  if (SHEET_API && !SHEET_KEY) console.warn("[B-Ceylon] SHEET_KEY is empty — writes may be rejected by Code.gs.");
  if (SHEET_KEY && /^https?:\/\//i.test(SHEET_KEY))
    console.warn("[B-Ceylon] SHEET_KEY looks like a URL — probably a paste mistake. Use the SECRET string from Code.gs (see SECURITY.md).");
})();
