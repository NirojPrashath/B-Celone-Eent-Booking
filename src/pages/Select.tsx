// Select — tier, quantity, attendee details (+ live seat availability).
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2, Crown, Loader2, Mail, Minus, Phone, Plus, ShieldAlert, Ticket, TriangleAlert, User, Zap,
} from "lucide-react";
import { EVENT, MAX_QTY_ONLINE, money, SERVICE_FEE_RATE, SHEET_CAT, TIERS, TierKey } from "../lib/config";
import { clamp01, isEmail, normalizeSLPhone } from "../lib/security";
import { useAuth } from "../lib/auth";
import { useStore } from "../lib/store";
import { Field, Notice } from "../components/ui";
import { pushLog } from "../lib/auth";

const TIER_ICONS: Record<TierKey, React.ReactNode> = {
  "Phase One": <Zap size={14} />,
  "At Gate": <Ticket size={14} />,
  VIP: <Crown size={14} />,
  "Royal Access": <Crown size={14} color="var(--gold)" />,
};

const Select: React.FC = () => {
  const nav = useNavigate();
  const { user } = useAuth();
  const { saveDraft, liveCounts, backend } = useStore();

  const [tier, setTier] = useState<TierKey>("Phase One");
  const [qty, setQty] = useState(1);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string }>({});

  useEffect(() => {
    if (user) { setName((v) => v || user.name); setEmail((v) => v || user.email); setPhone((v) => v || user.phone); }
  }, [user]);

  const t = TIERS[tier];
  const cat = SHEET_CAT[tier];
  const sub = t.price * qty;
  const fee = Math.round(sub * SERVICE_FEE_RATE);
  const grand = sub + fee;

  const availability = useMemo(() => {
    if (backend === "demo") return { kind: "demo" as const };
    if (!liveCounts) return { kind: "loading" as const };
    const sec = liveCounts.sections[cat];
    if (!sec) return { kind: "demo" as const };
    return { kind: qty > sec.left ? ("over" as const) : ("ok" as const), left: sec.left };
  }, [backend, liveCounts, cat, qty]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    const cleanName = clamp01(name, 60);
    if (!cleanName) errs.name = "Attendee name is required.";
    const phoneN = normalizeSLPhone(phone);
    if (phone.trim() && !phoneN) errs.phone = "Use a valid Sri Lankan mobile (07X XXX XXXX).";
    if (backend !== "demo" && !phoneN) errs.phone = "Phone is required for live bookings.";
    if (email.trim() && !isEmail(email)) errs.email = "That email doesn't look valid.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    if (availability.kind === "over") return; // button disabled anyway

    saveDraft({ tier, qty, name: cleanName, email: email.trim().toLowerCase(), phone: phoneN ?? phone.trim() });
    pushLog("Checkout started", `${tier} × ${qty}`);
    nav("/checkout");
  };

  return (
    <main className="section"><div className="wrap form-wrap">
      <h2>SELECT YOUR ACCESS</h2>
      <p className="lead">Phase One is the people's pick — Rs. 1,500 back at the bar. VIP decks for crews that roll deep.</p>

      <form className="form card" onSubmit={submit} noValidate>
        <div className="notice">
          <Ticket size={16} />
          <div>Booking for <b>{EVENT.name}</b> • 31 December 2026 • 7:00 PM • 21+ adults only</div>
        </div>

        {/* tier picker */}
        <div className="field">
          <label>Ticket category</label>
          <div className="tier-pick" role="radiogroup" aria-label="Ticket category">
            {(Object.keys(TIERS) as TierKey[]).map((k) => {
              const tt = TIERS[k];
              return (
                <button type="button" key={k} role="radio" aria-checked={tier === k}
                  className={`tier-opt ${tier === k ? "on" : ""}`} onClick={() => setTier(k)}>
                  <span className="tp-check"><CheckCircle2 size={18} /></span>
                  <span className="tp-name">{TIER_ICONS[k]} {k}</span>
                  <span className="tp-price">{money(tt.price)}</span>
                  <span className="tp-desc">{tt.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* quantity stepper */}
        <div className="field">
          <label htmlFor="qty-o">Quantity (max {MAX_QTY_ONLINE} online)</label>
          <div className="stepper">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={16} /></button>
            <output id="qty-o">{qty}</output>
            <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(MAX_QTY_ONLINE, q + 1))}><Plus size={16} /></button>
          </div>
        </div>

        {/* availability banner */}
        {availability.kind === "demo" && (
          <Notice tone="amber" icon={ShieldAlert}>
            <b>Demo mode</b> — booking saves on this device only. Section: <b>{cat.toUpperCase()}</b> • you need <b>{qty}</b> seat(s).
          </Notice>
        )}
        {availability.kind === "loading" && <Notice icon={Loader2}>Checking live availability…</Notice>}
        {availability.kind === "ok" && (
          <Notice tone="ok" icon={CheckCircle2}>
            Section: <b>{cat.toUpperCase()}</b> • <b>{availability.left}</b> seats left • you need <b>{qty}</b>.
          </Notice>
        )}
        {availability.kind === "over" && (
          <Notice tone="warn" icon={TriangleAlert}>
            Section <b>{cat.toUpperCase()}</b>: only <b>{availability.left}</b> left — you need {qty}. Lower the quantity or pick another tier.
          </Notice>
        )}

        <div className="form-grid">
          <Field label="Attendee name" icon={User} error={errors.name}>
            <div className="inwrap">
              <User size={15} />
              <input id="name" required autoComplete="name" value={name} maxLength={60}
                className={errors.name ? "bad" : ""} onChange={(e) => setName(e.target.value)} />
            </div>
          </Field>
          <Field label="Phone" icon={Phone} error={errors.phone} hint={backend === "demo" ? "Optional in demo mode" : "Required for live bookings"}>
            <div className="inwrap">
              <Phone size={15} />
              <input id="phone" autoComplete="tel" inputMode="tel" placeholder="07X XXX XXXX" value={phone} maxLength={14}
                className={errors.phone ? "bad" : ""} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </Field>
          <Field label="Email (for your records)" icon={Mail} error={errors.email} full>
            <div className="inwrap">
              <Mail size={15} />
              <input id="email" type="email" autoComplete="email" value={email} maxLength={120}
                className={errors.email ? "bad" : ""} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </Field>
        </div>

        <div className="summary"><span>Ticket price</span><b>{money(t.price)}</b></div>
        <div className="summary"><span>Subtotal ({qty} × {tier})</span><b>{money(sub)}</b></div>
        <div className="summary"><span>Service fee (2%)</span><b>{money(fee)}</b></div>
        <div className="summary"><span>Total</span><b className="total">{money(grand)}</b></div>

        <button className="btn primary" type="submit" disabled={availability.kind === "over"}>
          Continue to checkout
        </button>
      </form>
    </div></main>
  );
};

export default Select;
