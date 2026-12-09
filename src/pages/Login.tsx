// Login / Sign-up — rate-limited sign-in with lockout countdown,
// strong-password signup with live strength meter.
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Fingerprint, KeyRound, Lock, LogIn, Mail, Phone, ShieldCheck, Timer, TriangleAlert, User, UserPlus,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { passwordScore } from "../lib/security";
import { Field, Notice, PasswordInput, StrengthMeter } from "../components/ui";

function useTicker(active: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const i = window.setInterval(() => setN((x) => x + 1), 1000);
    return () => window.clearInterval(i);
  }, [active]);
  return n;
}

const fmtMs = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.ceil((ms % 60000) / 1000)).padStart(2, "0")}`;

const Login: React.FC = () => {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { login, signup, user, lockedMsFor } = useAuth();
  const [tab, setTab] = useState<"in" | "up">("in");

  // sign-in state
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [remember, setRemember] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // sign-up state
  const [sName, setSName] = useState("");
  const [sEmail, setSEmail] = useState("");
  const [sPhone, setSPhone] = useState("");
  const [sPw, setSPw] = useState("");
  const [sPw2, setSPw2] = useState("");
  const [sErr, setSErr] = useState("");

  const next = params.get("next") || "/account";
  useTicker(true); // re-render every second so the lockout countdown stays fresh
  const lockedMs = lockedMsFor(email || "x");

  useEffect(() => { if (user) nav(next, { replace: true }); }, [user, nav, next]);

  const doLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    // tiny delay blunts automated password spraying UX-side
    window.setTimeout(() => {
      const r = login(email, pw, remember);
      setBusy(false);
      if (!r.ok) { setErr(r.error || "Sign-in failed."); if (r.lockedMs) setPw(""); }
      else nav(next, { replace: true });
    }, 350);
  };

  const doSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setSErr("");
    if (sPw !== sPw2) { setSErr("Passwords don't match."); return; }
    if (!passwordScore(sPw).acceptable) { setSErr("Please meet the password requirements below."); return; }
    setBusy(true);
    window.setTimeout(() => {
      const r = signup({ name: sName, email: sEmail, phone: sPhone, password: sPw });
      setBusy(false);
      if (!r.ok) setSErr(r.error || "Could not create the account.");
      else nav(next, { replace: true });
    }, 350);
  };

  if (user) return null; // navigating away

  return (
    <main className="section"><div className="wrap">
      <h2>{tab === "in" ? "WELCOME BACK" : "JOIN THE CREW"}</h2>
      <p className="lead">One account for tickets, PDFs, cancellations and payment receipts.</p>

      <div className="auth-shell">
        <div className="auth-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "in"} className={tab === "in" ? "on" : ""} onClick={() => setTab("in")}><LogIn size={14} /> Sign in</button>
          <button role="tab" aria-selected={tab === "up"} className={tab === "up" ? "on" : ""} onClick={() => setTab("up")}><UserPlus size={14} /> Create account</button>
        </div>

        {tab === "in" ? (
          <form className="form card" onSubmit={doLogin} noValidate>
            <div className="iconbox" style={{ width: 56, height: 56 }}><Fingerprint size={26} /></div>
            {lockedMs > 0 ? (
              <div className="lockbox">
                <Lock size={30} color="var(--red)" />
                <div className="lockt">{fmtMs(lockedMs)}</div>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  Too many failed attempts — this account is locked. Try again when the timer ends.
                </p>
              </div>
            ) : (
              <>
                <Field label="Email" icon={Mail}>
                  <div className="inwrap"><Mail size={15} />
                    <input id="li-email" type="email" autoComplete="email" required maxLength={120}
                      value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                  </div>
                </Field>
                <Field label="Password" icon={KeyRound}>
                  <PasswordInput id="li-pw" value={pw} onChange={setPw} placeholder="Your password" />
                </Field>
                <label className="agree">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Remember this device for 2 weeks
                </label>
                {err && <div className="error"><TriangleAlert size={13} /> {err}</div>}
                <button className="btn primary wfull" type="submit" disabled={busy || !email || !pw}>
                  {busy ? "Checking…" : "Sign in securely"}
                </button>
              </>
            )}
            <Notice icon={Timer}>
              Brute-force protection: 5 failed attempts locks this account for 5 minutes on this device.
            </Notice>
          </form>
        ) : (
          <form className="form card" onSubmit={doSignup} noValidate>
            <div className="iconbox" style={{ width: 56, height: 56 }}><ShieldCheck size={26} /></div>
            <Field label="Full name" icon={User}>
              <div className="inwrap"><User size={15} />
                <input id="su-name" autoComplete="name" required maxLength={60} value={sName}
                  onChange={(e) => setSName(e.target.value)} placeholder="Amal Perera" />
              </div>
            </Field>
            <div className="form-grid">
              <Field label="Email" icon={Mail}>
                <div className="inwrap"><Mail size={15} />
                  <input id="su-email" type="email" autoComplete="email" required maxLength={120} value={sEmail}
                    onChange={(e) => setSEmail(e.target.value)} placeholder="you@example.com" />
                </div>
              </Field>
              <Field label="Mobile (Sri Lanka)" icon={Phone}>
                <div className="inwrap"><Phone size={15} />
                  <input id="su-phone" inputMode="tel" autoComplete="tel" required maxLength={14} value={sPhone}
                    onChange={(e) => setSPhone(e.target.value)} placeholder="07X XXX XXXX" />
                </div>
              </Field>
            </div>
            <Field label="Password" icon={KeyRound}>
              <PasswordInput id="su-pw" value={sPw} onChange={setSPw} autoComplete="new-password" placeholder="Create a strong password" />
            </Field>
            <StrengthMeter password={sPw} />
            <Field label="Confirm password" icon={KeyRound}>
              <PasswordInput id="su-pw2" value={sPw2} onChange={setSPw2} autoComplete="new-password" placeholder="Repeat the password"
                invalid={Boolean(sPw2 && sPw !== sPw2)} />
            </Field>
            {sErr && <div className="error"><TriangleAlert size={13} /> {sErr}</div>}
            <button className="btn primary wfull" type="submit" disabled={busy || !sName || !sEmail || !sPw}>
              {busy ? "Creating…" : "Create my account"}
            </button>
            <Notice icon={Lock}>
              Passwords are salted + hashed on-device (60,000-round SHA-256) — the plaintext never leaves this form. Swap in your identity provider later without touching the UI.
            </Notice>
          </form>
        )}
      </div>
    </div>
    </main>
  );
};

export default Login;
