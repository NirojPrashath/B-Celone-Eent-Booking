// ============================================================
// SHEET API CLIENT — hardened transport for the Apps Script backend.
//   • 9s timeout via AbortController (no hanging spinners, ever)
//   • strict response-shape validation before trusting any payload
//   • request signing (sig + nonce + ts) for future server verification
//   • idempotency keys so a double-tap can never double-book
//   • user-safe errors — raw responses/secrets never leak to the UI
// ============================================================
import { SHEET_API, SHEET_KEY } from "./config";
import { signRequest } from "./security";

export interface SectionCount { limit: number; sold: number; left: number; }
export interface LiveCounts {
  ok: boolean;
  sections: Record<string, SectionCount>;
}
export interface BookResponse extends LiveCounts { bookingId?: string; error?: string; }

export class ApiError extends Error {
  constructor(public safeMessage: string) {
    super(safeMessage);
    this.name = "ApiError";
  }
}

export const isLive = () => Boolean(SHEET_API);

const TIMEOUT_MS = 9000;

async function request<T>(params: Record<string, string>, validator: (d: unknown) => d is T): Promise<T> {
  const url = SHEET_API + "?" + new URLSearchParams(params).toString();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, { signal: ctrl.signal, redirect: "follow", credentials: "omit" });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === "AbortError") throw new ApiError("The booking server is taking too long — check your connection and try again.");
    throw new ApiError("Could not reach the booking server. You appear to be offline.");
  }
  clearTimeout(timer);
  if (!res.ok) throw new ApiError(`The booking server returned an error (${res.status}). Try again in a moment.`);
  let data: unknown;
  try { data = await res.json(); }
  catch { throw new ApiError("The booking server sent an unreadable reply. Try again in a moment."); }
  if (!validator(data)) throw new ApiError("The booking server sent an unexpected reply. Try again in a moment.");
  return data;
}

/* ---------- validators (never trust the wire blindly) ---------- */
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
function isSection(o: unknown): o is SectionCount {
  return !!o && typeof o === "object" && isNum((o as SectionCount).limit) && isNum((o as SectionCount).sold) && isNum((o as SectionCount).left);
}
export function isCounts(d: unknown): d is LiveCounts {
  if (!d || typeof d !== "object") return false;
  const o = d as LiveCounts;
  if (o.ok !== true || !o.sections || typeof o.sections !== "object") return false;
  return Object.values(o.sections).every(isSection);
}
function isBookResponse(d: unknown): d is BookResponse {
  if (!d || typeof d !== "object") return false;
  const o = d as BookResponse;
  if (typeof o.ok !== "boolean") return false;
  if (o.ok) return isCounts(d) && typeof o.bookingId === "string" && o.bookingId.length >= 6;
  return typeof o.error === "string" || o.error === undefined;
}

/* ---------- endpoints ---------- */
export async function fetchCounts(): Promise<LiveCounts | null> {
  if (!SHEET_API) return null;
  try {
    return await request<LiveCounts>({ action: "counts" }, isCounts);
  } catch {
    return null; // counts are advisory — callers fall back to demo mode
  }
}

export interface BookPayload {
  name: string; phone: string; email: string; event: string;
  category: string; tier: string; units: string; seatsEach: string; total: string;
  paymentRef?: string; paymentProvider?: string;
}

export async function bookSeats(payload: BookPayload, idempotencyKey: string): Promise<BookResponse> {
  const sig = signRequest("book", payload as unknown as Record<string, string>);
  return request<BookResponse>(
    {
      action: "book",
      key: SHEET_KEY,
      ...payload,
      ...(payload.paymentRef ? { paymentRef: payload.paymentRef } : {}),
      ...(payload.paymentProvider ? { paymentProvider: payload.paymentProvider } : {}),
      idempotency: idempotencyKey,
      ...sig,
    },
    isBookResponse,
  );
}

export async function cancelBooking(bookingIdToCancel: string): Promise<LiveCounts> {
  const sig = signRequest("cancel", { id: bookingIdToCancel });
  return request<LiveCounts & { ok: boolean }>(
    { action: "cancel", key: SHEET_KEY, id: bookingIdToCancel, ...sig },
    (d): d is LiveCounts & { ok: boolean } => isCounts(d),
  );
}
