// Checkout — review, auth gate, payment method + gateway execution, booking.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2, Clock3, CreditCard, Globe2, HandCoins, Landmark, Lock, ShieldCheck,
  TriangleAlert, Wallet,
} from "lucide-react";
import { EVENT, money, SEC, SERVICE_FEE_RATE, SHEET_CAT, TIERS } from "../lib/config";
import { useAuth } from "../lib/auth";
import { useStore } from "../lib/store";
import { bookSeats, isLive } from "../lib/sheet";
import { getProviders, PaymentResult, PaymentStatus, validateCard, CardDetails } from "../lib/payments";
import { bookingId, cardBrand, formatCardNumber, RateLimiter, uuid } from "../lib/security";
import type { ReservationCore } from "../lib/store";
import { Field, Notice } from "../components/ui";
import { pushLog } from "../lib/auth";

/* rate limiters live at module scope so reloads of the component keep state */
const bookingLimiter = new RateLimiter(1, SEC.bookingCooldownSeconds * 1000);

type Phase = "idle" | "paying" | "booking";

const METHOD_ICONS: Record<string, React.ReactNode> = {
  venue: <HandCoins size={20} />,
  sandbox: <CreditCard size={20} />,
  payhere: <Landmark size={20} />,
  stripe: <Globe2 size={20} />,
};

const INITIAL_CARD: CardDetails = { holder: "", number: "", expMonth: "", expYear: "", cvc: "" };

const Checkout: React.FC = () => {
  const nav = useNavigate();
  const { user, ready } = useAuth();
  const { draft, clearDraft, addReservation, liveCounts, refreshCounts, backend } = useStore();

  const providers = useMemo(() => getProviders(), []);
  const [method, setMethod] = useState<string>("venue");
  const [card, setCard] = useState<CardDetails>(INITIAL_CARD);
  const [cardErr, setCardErr] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [steps, setSteps] = useState<string[]>([]);
  const [cooldown, setCooldown] = useState(0);
  const [declines, setDeclines] = useState(0);
  const [payLockUntil, setPayLockUntil] = useState(0);
  const idempotencyRef = useRef<string>(uuid());

  const t = draft ? TIERS[draft.tier] : null;
  const sub = draft && t ? t.price * draft.qty : 0;
  const fee = Math.round(sub * SERVICE_FEE_RATE);
  const total = sub + fee;

  // cooldown ticker (booking + payment lock)
  useEffect(() => {
    if (cooldown <= 0 && payLockUntil <= Date.now()) return;
    const i = window.setInterval(() => {
      setCooldown(() => Math.ceil(bookingLimiter.remaining() / 1000));
      if (payLockUntil && payLockUntil <= Date.now()) { setPayLockUntil(0); setDeclines(0); }
    }, 500);
    return () => window.clearInterval(i);
  }, [cooldown, payLockUntil]);

  // auth gate — bookings are tied to an account (SEC.requireAuthToBook)
  const needLogin = SEC.requireAuthToBook && ready && !user;
  useEffect(() => { if (needLogin) pushLog("Checkout blocked", "not signed in"); }, [needLogin]);

  if (!ready) return <main className="section"><div className="wrap form-wrap"><div className="empty">Loading…</div></div></main>;

  if (needLogin) {
    const next = encodeURIComponent("/checkout");
    return (
      <main className="section"><div className="wrap form-wrap">
        <h2>SIGN IN TO CONTINUE</h2>
        <p className="lead">For your protection, reservations are tied to a B-Ceylon account — it keeps your tickets findable, printable and cancellable.</p>
        <div className="card form" style={{ textAlign: "center", alignItems: "center" }}>
          <div className="iconbox" style={{ width: 64, height: 64 }}><Lock size={28} /></div>
          <p className="muted" style={{ maxWidth: 420 }}>Sign in, or create a free account in under a minute. Your draft (<b>{draft ? `${TIERS[draft.tier].category} × ${draft.qty}` : "tickets"}</b>) is saved for {SEC.draftTtlMinutes} minutes.</p>
          <div className="actions">
            <Link className="btn primary" to={`/login?next=${next}`}>Sign in / Create account</Link>
            <Link className="btn ghost" to="/select">Back to tickets</Link>
          </div>
        </div>
      </div></main>
    );
  }

  if (!draft || !t) {
    return (
      <main className="section"><div className="wrap form-wrap">
        <h2>CHECKOUT</h2>
        <div className="empty">Your booking session is empty or expired.<br /><Link className="btn primary" to="/select" style={{ marginTop: 14 }}>Choose tickets</Link></div>
      </div></main>
    );
  }

  const provider = providers.find((p) => p.id === method);
  const needsCard = method === "sandbox" || (provider?.requiresCard && method !== "venue");
  const brand = cardBrand(card.number);
  const payLocked = payLockUntil > Date.now();

  const pushStep = (s: string) => setSteps((prev) => (prev.includes(s) ? prev : [...prev, s]));

  async function finalizeBooking(paymentLabel: string, result?: PaymentResult): Promise<void> {
    setPhase("booking");
    pushStep("Reserving your seats…");
    const remote = isLive();
    const base: Omit<ReservationCore, "id"> = {
      name: draft!.name, email: draft!.email, phone: draft!.phone,
      tier: draft!.tier, qty: draft!.qty, section: t!.section,
      fee, total, status: "confirmed",
      payment: paymentLabel,
      paymentRef: result?.paymentId, paymentBrand: result?.brand, paymentLast4: result?.last4,
      created: new Date().toISOString(), remote,
      ownerEmail: user?.email,
    };

    if (remote) {
      const data = await bookSeats({
        name: draft!.name, phone: draft!.phone, email: draft!.email || "",
        event: EVENT.name, category: SHEET_CAT[draft!.tier] || "normal", tier: draft!.tier,
        units: String(draft!.qty), seatsEach: "1", total: String(total),
        paymentRef: result?.paymentId, paymentProvider: method === "venue" ? "venue" : method,
      }, idempotencyRef.current);
      if (!data.ok || !data.bookingId) {
        refreshCounts();
        throw new Error(data.error || "The booking server rejected the reservation — your card was NOT kept on file.");
      }
      const rec = addReservation({ ...base, id: data.bookingId, remote: true });
      finish(rec.id);
      return;
    }
    // demo / server down → local record so the flow never dead-ends
    const rec = addReservation({ ...base, id: bookingId(), remote: false });
    finish(rec.id);
  }

  function finish(id: string) {
    clearDraft();
    pushLog("Reservation confirmed", id);
    idempotencyRef.current = uuid();
    nav("/confirmation?id=" + encodeURIComponent(id));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCardErr(null);

    if (!agree) { setError("Please accept the booking terms before continuing."); return; }
    if (payLocked) { setError(`Payments are paused for ${Math.ceil((payLockUntil - Date.now()) / 1000)}s after repeated declines.`); return; }

    const wait = bookingLimiter.attempt();
    if (wait > 0) { setCooldown(Math.ceil(wait / 1000)); setError(`Easy — one attempt every ${SEC.bookingCooldownSeconds}s. Try again shortly.`); return; }

    // live oversell guard, re-checked at submit time
    if (isLive() && liveCounts) {
      const cat = SHEET_CAT[draft!.tier] || "normal";
      const left = liveCounts.sections[cat]?.left ?? Infinity;
      if (draft!.qty > left) { setError(`Only ${left} seat(s) left in ${cat.toUpperCase()} — go back and lower the quantity or tier.`); return; }
    }

    try {
      if (method === "venue") {
        setPhase("booking"); setSteps([]);
        await finalizeBooking("Pay at venue");
        return;
      }

      const p = provider!;
      if (!p.isConfigured()) { setError("That gateway isn't configured yet — pick Sandbox or Pay at venue."); return; }

      let cardPayload: CardDetails | undefined;
      if (needsCard) {
        const err = validateCard(card);
        if (err) { setCardErr(err); return; }
        cardPayload = card;
      }

      setPhase("paying"); setSteps([]);
      const orderId = idempotencyRef.current; // stable per attempt-session
      const result = await p.pay({
        amount: total, currency: "LKR", orderId,
        description: `${EVENT.name} — ${draft!.tier} × ${draft!.qty}`,
        customer: { name: draft!.name, email: draft!.email, phone: draft!.phone },
      }, cardPayload, pushStep);

      if (!result.ok) {
        setPhase("idle");
        const n = declines + 1; setDeclines(n);
        pushLog("Payment declined", `${method} • attempt ${n}`);
        if (n >= SEC.paymentMaxDeclines) {
          setPayLockUntil(Date.now() + SEC.paymentCooldownSeconds * 1000);
          setError(`Payment declined ${n} times — card entry is paused for ${SEC.paymentCooldownSeconds}s for your bank's safety. You can still choose "Pay at venue".`);
        } else {
          setError(result.message + ` (Attempt ${n}/${SEC.paymentMaxDeclines})`);
        }
        return;
      }

      pushStep("Payment approved. Finalizing reservation…");
      pushLog("Payment approved", `${result.paymentId} • ${method}`);
      await finalizeBooking(`Card — ${p.label}`, result);
    } catch (err) {
      setPhase("idle");
      setError(err instanceof Error ? err.message : "Something went wrong — please try again.");
      refreshCounts();
    }
  }

  const paying = phase !== "idle";

  return (
    <main className="section"><div className="wrap form-wrap">
      <h2>CHECKOUT</h2>
      <p className="lead">Final review. Nothing is confirmed until you submit this step.</p>

      <form id="checkout" className="form card" onSubmit={onSubmit} noValidate>
        <Notice icon={ShieldCheck}>
          Booking for <b>{EVENT.name}</b> • {EVENT.date} • {EVENT.time} • 21+ adults only
          {backend === "demo" && <> — <b>demo mode</b>, saved on this device.</>}
        </Notice>

        <div className="summary"><span>Customer</span><b>{draft.name}</b></div>
        <div className="summary"><span>Access</span><b>{t.category} • {t.section}</b></div>
        <div className="summary"><span>Quantity</span><b>{draft.qty} × {draft.tier}</b></div>
        <div className="summary"><span>Tickets</span><b>{money(sub)}</b></div>
        <div className="summary"><span>Service fee</span><b>{money(fee)}</b></div>
        <div className="summary"><span>Total</span><b className="total">{money(total)}</b></div>

        {/* ------------- payment methods ------------- */}
        <div className="field">
          <label>Payment method</label>
          <div className="pmethods" role="radiogroup" aria-label="Payment method">
            <button type="button" role="radio" aria-checked={method === "venue"}
              className={`pmethod ${method === "venue" ? "on" : ""}`} onClick={() => setMethod("venue")}>
              <span className="pm-ic">{METHOD_ICONS.venue}</span>
              <span style={{ flex: 1 }}>
                <span className="pm-name">Pay at venue <span className="pm-tag tag-live">No charge now</span></span>
                <span className="pm-desc">Reserve now, pay cash/card at the gate. QR still issued instantly.</span>
              </span>
            </button>
            {providers.map((p) => (
              <button type="button" key={p.id} role="radio" aria-checked={method === p.id}
                className={`pmethod ${method === p.id ? "on" : ""}`}
                disabled={!p.isConfigured()}
                onClick={() => setMethod(p.id)}>
                <span className="pm-ic">{METHOD_ICONS[p.id]}</span>
                <span style={{ flex: 1 }}>
                  <span className="pm-name">
                    {p.label}
                    {p.id === "sandbox" && <span className="pm-tag tag-test">Test mode</span>}
                    {p.id !== "sandbox" && !p.isConfigured() && <span className="pm-tag tag-soon">Needs keys</span>}
                  </span>
                  <span className="pm-desc">{p.tagline}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ------------- card form (sandbox / future stripe elements) ------------- */}
        {needsCard && (
          <div className="cardfields">
            <Field label="Name on card">
              <div className="inwrap"><CreditCard size={15} />
                <input value={card.holder} autoComplete="cc-name" maxLength={60}
                  onChange={(e) => setCard({ ...card, holder: e.target.value })} placeholder="A. PERERA" />
              </div>
            </Field>
            <Field label="Card number">
              <div className="inwrap"><Lock size={15} />
                <input value={card.number} inputMode="numeric" autoComplete="cc-number" maxLength={23}
                  onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
                  placeholder="4242 4242 4242 4242" style={{ paddingRight: 96 }} />
                {brand !== "unknown" && <span className="cardbrand">{brand}</span>}
              </div>
            </Field>
            <div className="cols">
              <Field label="Expiry (MM / YY)">
                <div style={{ display: "flex", gap: 8 }}>
                  <input value={card.expMonth} inputMode="numeric" placeholder="MM" maxLength={2} autoComplete="cc-exp-month"
                    onChange={(e) => setCard({ ...card, expMonth: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
                  <input value={card.expYear} inputMode="numeric" placeholder="YY" maxLength={2} autoComplete="cc-exp-year"
                    onChange={(e) => setCard({ ...card, expYear: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
                </div>
              </Field>
              <Field label="CVC">
                <input value={card.cvc} inputMode="numeric" placeholder="123" maxLength={4} autoComplete="cc-csc"
                  onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
              </Field>
            </div>
            {cardErr && <div className="error"><TriangleAlert size={13} /> {cardErr}</div>}
            <Notice tone="amber" icon={Wallet}>
              <b>Sandbox mode — no real money moves.</b> Try <code>4242 4242 4242 4242</code> (approve),
              <code> 4000 0000 0000 3220</code> (3-D Secure), <code>4000 0000 0000 0002</code> (decline).
            </Notice>
          </div>
        )}

        <label className="agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          I confirm my details, I am 21 or older, and I understand that cancellation/support is handled using my reservation number.
        </label>

        {error && <div className="error"><TriangleAlert size={13} /> {error}</div>}
        {payLocked && <Notice tone="warn" icon={Clock3}>Card entry paused for {Math.ceil((payLockUntil - Date.now()) / 1000)}s after repeated declines.</Notice>}

        <button className="btn primary wfull" type="submit" disabled={paying || payLocked || cooldown > 0 || (needsCard && payLocked)}>
          {phase === "paying" ? "Processing payment…" : phase === "booking" ? "Reserving your seats…"
            : cooldown > 0 ? `Wait ${cooldown}s…`
            : method === "venue" ? "Confirm reservation" : `Pay ${money(total)} securely`}
        </button>

        <div className="muted" style={{ fontSize: 11.5, display: "flex", gap: 6, alignItems: "center", justifyContent: "center" }}>
          <Lock size={12} /> Card numbers are validated on-device (Luhn) and never stored. Requests are signed + idempotent.
        </div>
      </form>

      {/* ------------- processing overlay ------------- */}
      {paying && (
        <div className="poverlay" role="alertdialog" aria-live="assertive" aria-label="Payment processing">
          <div className="pmodal">
            <div className="spin" />
            <h3>{phase === "paying" ? "Processing your payment" : "Reserving your seats"}</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Do not close or refresh this tab.</p>
            <div className="steps">
              {steps.map((s) => (
                <span key={s} className="done"><CheckCircle2 size={14} /> {s}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div></main>
  );
};

// keep TS happy about the PaymentStatus export being referenced in docs
export type { PaymentStatus };

export default Checkout;
