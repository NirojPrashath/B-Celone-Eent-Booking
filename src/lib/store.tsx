// ============================================================
// STORE — reservations + checkout draft + live seat counts.
//
// Local records carry an integrity checksum; edited/tampered entries
// are flagged in the UI instead of trusted silently. Real oversell
// protection + cancellation authority live in Code.gs when live.
// ============================================================
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SEC, TIERS, TierKey } from "./config";
import { recordChecksum } from "./security";
import { cancelBooking, fetchCounts, isLive, LiveCounts } from "./sheet";

const STORE_KEY = "bceylon_reservations_v2";
const DRAFT_KEY = "bceylon_checkout";

export interface Reservation {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: TierKey;
  qty: number;
  section: string;
  fee: number;
  total: number;
  status: "confirmed" | "cancelled";
  payment: string;              // method label ("Pay at venue", "Card — Sandbox Gateway", …)
  paymentRef?: string;          // gateway reference when paid online
  paymentBrand?: string;
  paymentLast4?: string;
  created: string;              // ISO
  remote: boolean;              // synced to the crew Sheet?
  ownerEmail?: string;          // account that placed it
  checksum: string;             // tamper detection
}
export type ReservationCore = Omit<Reservation, "checksum">;

export interface Draft {
  tier: TierKey;
  qty: number;
  name: string;
  email: string;
  phone: string;
  createdAt: number;
}

export interface VerifiedReservation extends Reservation { tampered: boolean }

export function withChecksum(core: ReservationCore): Reservation {
  const { ...rest } = core;
  const checksum = recordChecksum({ ...rest });
  return { ...rest, checksum };
}
export function verify(r: Reservation): boolean {
  const { checksum, ...core } = r;
  return recordChecksum(core) === checksum;
}

function readRaw(): Reservation[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
function writeRaw(v: Reservation[]) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch { /* quota */ } }

export function loadDraft(): Draft | null {
  try {
    const d: Draft | null = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (!d) return null;
    if (!TIERS[d.tier] || !(d.qty >= 1) || !d.name) return null;
    if (Date.now() - d.createdAt > SEC.draftTtlMinutes * 60_000) { localStorage.removeItem(DRAFT_KEY); return null; }
    return d;
  } catch { return null; }
}

interface StoreValue {
  reservations: VerifiedReservation[];
  draft: Draft | null;
  saveDraft(d: Omit<Draft, "createdAt">): void;
  clearDraft(): void;
  addReservation(core: ReservationCore): VerifiedReservation;
  cancelReservation(id: string): Promise<{ ok: boolean; error?: string }>;
  findReservation(id: string | null | undefined): VerifiedReservation | undefined;
  liveCounts: LiveCounts | null;
  backend: "demo" | "live" | "unreachable";
  refreshCounts(): Promise<void>;
}

const StoreCtx = createContext<StoreValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rows, setRows] = useState<VerifiedReservation[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [liveCounts, setLiveCounts] = useState<LiveCounts | null>(null);
  const [backend, setBackend] = useState<StoreValue["backend"]>(isLive() ? "unreachable" : "demo");

  // hydrate + checksum legacy rows (migrates gracefully: unchecked → re-signed)
  useEffect(() => {
    const migrated = readRaw().map((r) => (r && typeof r === "object" && r.checksum ? r : withChecksum({ ...r, checksum: undefined } as unknown as ReservationCore)));
    writeRaw(migrated.map(({ ...r }) => r));
    setRows(migrated.map((r) => ({ ...r, tampered: !verify(r) })));
    setDraft(loadDraft());
  }, []);

  const refreshCounts = useCallback(async () => {
    if (!isLive()) { setBackend("demo"); return; }
    const c = await fetchCounts();
    setLiveCounts(c);
    setBackend(c ? "live" : "unreachable");
  }, []);

  useEffect(() => { refreshCounts(); }, [refreshCounts]);

  const persist = useCallback((next: VerifiedReservation[]) => {
    setRows(next);
    writeRaw(next.map((v) => { const { tampered, ...r } = v; void tampered; return r; }));
  }, []);

  const addReservation = useCallback((core: ReservationCore): VerifiedReservation => {
    const rec: VerifiedReservation = { ...withChecksum(core), tampered: false };
    persist([rec, ...rows]);
    return rec;
  }, [rows, persist]);

  const cancelReservation = useCallback(async (id: string) => {
    const rec = rows.find((r) => r.id === id);
    if (!rec) return { ok: false, error: "Reservation not found." };
    if (rec.remote && isLive()) {
      try {
        const counts = await cancelBooking(id);
        setLiveCounts(counts);
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Cancel failed — try again." };
      }
    }
    persist(rows.map((r) => {
      if (r.id !== id) return r;
      const { checksum, ...core } = r; void checksum;
      const updated = withChecksum({ ...(core as ReservationCore), status: "cancelled" });
      return { ...updated, tampered: false };
    }));
    return { ok: true };
  }, [rows, persist]);

  const saveDraft: StoreValue["saveDraft"] = useCallback((d) => {
    const full: Draft = { ...d, createdAt: Date.now() };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(full)); } catch { /* ignore */ }
    setDraft(full);
  }, []);

  const clearDraft = useCallback(() => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    setDraft(null);
  }, []);

  const findReservation = useCallback((id?: string | null) => rows.find((r) => r.id === id), [rows]);

  const value = useMemo<StoreValue>(() => ({
    reservations: rows, draft, saveDraft, clearDraft, addReservation,
    cancelReservation, findReservation, liveCounts, backend, refreshCounts,
  }), [rows, draft, saveDraft, clearDraft, addReservation, cancelReservation, findReservation, liveCounts, backend, refreshCounts]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
};

export function useStore(): StoreValue {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
