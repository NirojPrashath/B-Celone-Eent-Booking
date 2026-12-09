// Account — profile, session info, change password, security log, danger zone.
import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import {
  Activity, BadgeCheck, Clock3, KeyRound, LogOut, Mail, Phone, ShieldCheck,
  Smartphone, Trash2, TriangleAlert, UserRound,
} from "lucide-react";
import { readLog, useAuth } from "../lib/auth";
import { SEC } from "../lib/config";
import { Btn, Field, Notice, PasswordInput, StrengthMeter, toast } from "../components/ui";

const Account: React.FC = () => {
  const { user, session, logout, changePassword, deleteAccount, ready } = useAuth();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [delPw, setDelPw] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const log = readLog();

  if (ready && !user) return <Navigate to="/login?next=/account" replace />;
  if (!user) return null;

  const doChangePw = (e: React.FormEvent) => {
    e.preventDefault();
    const r = changePassword(cur, next);
    setPwMsg({ ok: r.ok, text: r.ok ? "Password updated. Use it from your next sign-in." : (r.error || "Failed.") });
    if (r.ok) { setCur(""); setNext(""); }
  };

  const doDelete = () => {
    const r = deleteAccount(delPw);
    if (r.ok) toast("Account deleted. Take care.", "ok");
    else toast(r.error || "Could not delete.", "err");
    setDelPw(""); setConfirmDel(false);
  };

  const exp = session ? new Date(session.expiresAt) : null;

  return (
    <main className="section"><div className="wrap" style={{ maxWidth: 880 }}>
      <h2 style={{ textAlign: "left" }}>MY ACCOUNT</h2>
      <p className="lead" style={{ textAlign: "left", marginLeft: 0 }}>Profile, session and security controls.</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 18, alignItems: "start" }}>
        {/* profile */}
        <div className="card">
          <div className="iconbox" style={{ marginBottom: 12 }}><UserRound size={24} /></div>
          <h3 style={{ marginTop: 0 }}>{user.name}</h3>
          <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><Mail size={14} /> {user.email}</p>
          <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><Phone size={14} /> {user.phone}</p>
          <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><BadgeCheck size={14} /> Member since {new Date(user.createdAt).toLocaleDateString("en-LK", { year: "numeric", month: "long", day: "numeric" })}</p>
          {exp && (
            <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><Clock3 size={14} /> Session ends {exp.toLocaleString("en-LK", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })} {session?.remember ? "(remembered device)" : ""}</p>
          )}
          <div className="actions-row" style={{ marginTop: 12 }}>
            <Btn to="/reservations" variant="primary" size="small">My reservations</Btn>
            <Btn variant="ghost" size="small" icon={LogOut} onClick={() => { logout(); toast("Signed out.", "ok"); }}>Sign out</Btn>
          </div>
        </div>

        {/* change password */}
        <form className="card form" onSubmit={doChangePw}>
          <h3 style={{ marginTop: 0, display: "flex", gap: 8, alignItems: "center" }}><KeyRound size={18} /> Change password</h3>
          <Field label="Current password">
            <PasswordInput id="cp-cur" value={cur} onChange={setCur} autoComplete="current-password" placeholder="Current password" />
          </Field>
          <Field label="New password">
            <PasswordInput id="cp-next" value={next} onChange={setNext} autoComplete="new-password" placeholder="New password" />
          </Field>
          <StrengthMeter password={next} showRules={false} />
          {pwMsg && <Notice tone={pwMsg.ok ? "ok" : "warn"}>{pwMsg.text}</Notice>}
          <button className="btn primary" type="submit" disabled={!cur || !next} style={{ justifySelf: "start" }}>Update password</button>
        </form>

        {/* security log */}
        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <h3 style={{ marginTop: 0, display: "flex", gap: 8, alignItems: "center" }}><Activity size={18} /> Security log — this device</h3>
          <p className="muted" style={{ fontSize: 12.5, marginTop: 0 }}>Sign-ins, failures, password changes and booking events. Only stored locally, never uploaded.</p>
          <div className="seclog">
            {log.length === 0 && <span className="muted">No events yet.</span>}
            {log.slice(0, 20).map((e, i) => (
              <div className="row" key={i}>
                <ShieldCheck size={14} color={/fail|locked|deleted/i.test(e.type) ? "var(--red)" : "var(--green)"} style={{ marginTop: 2 }} />
                <div><b>{e.type}</b><div className="muted" style={{ fontSize: 11.5 }}>{e.detail}</div></div>
                <time>{new Date(e.ts).toLocaleString("en-LK", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</time>
              </div>
            ))}
          </div>
        </div>

        {/* danger zone */}
        <div className="card" style={{ gridColumn: "1 / -1", borderColor: "rgba(251,113,133,.3)" }}>
          <h3 style={{ marginTop: 0, display: "flex", gap: 8, alignItems: "center", color: "var(--red)" }}><Trash2 size={18} /> Danger zone</h3>
          <p className="muted" style={{ fontSize: 13 }}>Deleting your account removes the profile from this device. Existing reservations stay valid and can still be cancelled with their Booking ID.</p>
          {!confirmDel ? (
            <Btn variant="danger" size="small" icon={Trash2} onClick={() => setConfirmDel(true)} style={{ justifySelf: "start" }}>Delete my account</Btn>
          ) : (
            <div className="form" style={{ maxWidth: 360 }}>
              <Notice tone="warn" icon={TriangleAlert}>This can't be undone. Enter your password to confirm.</Notice>
              <PasswordInput id="del-pw" value={delPw} onChange={setDelPw} autoComplete="current-password" placeholder="Your password" />
              <div className="actions-row">
                <Btn variant="danger" size="small" onClick={doDelete} disabled={!delPw}>Yes, delete permanently</Btn>
                <Btn variant="ghost" size="small" onClick={() => { setConfirmDel(false); setDelPw(""); }}>Keep my account</Btn>
              </div>
            </div>
          )}
          <div style={{ marginTop: 16 }}>
            <Notice icon={Smartphone}>
              Demo-grade local auth, production-shaped flows: salted iterated hashing, {SEC.loginMaxAttempts}-attempt lockout, expiring sessions, tamper-evident storage. When you add a real backend, replace <code>lib/auth.tsx</code> only — the UI stays untouched.
            </Notice>
          </div>
        </div>
      </div>
    </div></main>
  );
};

export default Account;
