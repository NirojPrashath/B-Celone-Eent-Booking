// ============================================================
// AUTH — client-side account system (demo-grade, production-shaped).
//
//  • Passwords are NEVER stored or logged — only salted, iterated
//    SHA-256 digests (SEC.pwKdfRounds). Swap hashPassword() for
//    bcrypt/argon2 when you move auth server-side (SECURITY.md §2).
//  • Login is rate-limited with a persisted lockout (survives refresh).
//  • Sessions are random 128-bit tokens with expiry + sliding checks;
//    "remember me" persists to localStorage, otherwise sessionStorage.
//  • A local security log (sign-ins, failures, password changes) is
//    visible on the Account page — transparency builds trust.
// ============================================================
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SEC } from "./config";
import {
  clearLock, clamp01, hashPassword, isEmail, isName, normalizeSLPhone,
  passwordScore, randomToken, readLock, recordFail,
} from "./security";

const USERS_KEY = "bc_users_v1";
const SESS_KEY = "bc_session_v1";
const LOG_KEY = "bc_seclog_v1";

export interface Account { id: string; name: string; email: string; phone: string; createdAt: string; }
interface StoredUser extends Account { hash: string; salt: string; }
interface Session { token: string; email: string; expiresAt: number; remember: boolean; issuedAt: number; }
export interface SecEvent { ts: number; type: string; detail: string; }

function loadUsers(): StoredUser[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; }
}
function saveUsers(u: StoredUser[]) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

function readSession(): Session | null {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const s: Session | null = JSON.parse(store.getItem(SESS_KEY) || "null");
      if (s && s.expiresAt > Date.now()) return s;
      if (s) store.removeItem(SESS_KEY); // expired → sweep
    } catch { /* ignore */ }
  }
  return null;
}
function writeSession(s: Session | null, remember: boolean) {
  sessionStorage.removeItem(SESS_KEY);
  localStorage.removeItem(SESS_KEY);
  if (!s) return;
  (remember ? localStorage : sessionStorage).setItem(SESS_KEY, JSON.stringify(s));
}

export function pushLog(type: string, detail: string) {
  try {
    const log: SecEvent[] = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    log.unshift({ ts: Date.now(), type, detail });
    localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 50)));
  } catch { /* ignore */ }
}
export function readLog(): SecEvent[] {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch { return []; }
}

export interface AuthContextValue {
  user: Account | null;
  ready: boolean;
  session: Session | null;
  login(email: string, password: string, remember: boolean): { ok: boolean; error?: string; lockedMs?: number };
  signup(input: { name: string; email: string; phone: string; password: string }): { ok: boolean; error?: string };
  logout(reason?: string): void;
  changePassword(current: string, next: string): { ok: boolean; error?: string };
  deleteAccount(password: string): { ok: boolean; error?: string };
  lockedMsFor(email: string): number;
}

const AuthCtx = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Account | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const timerRef = useRef<number | null>(null);

  // restore session on mount
  useEffect(() => {
    const s = readSession();
    if (s) {
      const u = loadUsers().find((x) => x.email.toLowerCase() === s.email.toLowerCase());
      if (u) {
        setUser({ id: u.id, name: u.name, email: u.email, phone: u.phone, createdAt: u.createdAt });
        setSession(s);
      } else writeSession(null, false);
    }
    setReady(true);
  }, []);

  // auto-logout when the session expires
  useEffect(() => {
    if (!session) return;
    const ms = session.expiresAt - Date.now();
    timerRef.current = window.setTimeout(() => logout("Your session expired — please sign in again."), ms + 250);
    return () => { if (timerRef.current) window.clearTimeout(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const lockedMsFor = useCallback((email: string) => {
    const l = readLock("login:" + email.trim().toLowerCase());
    return Math.max(0, (l.until || 0) - Date.now());
  }, []);

  const login: AuthContextValue["login"] = useCallback((email, password, remember) => {
    const em = email.trim().toLowerCase();
    const locked = lockedMsFor(em);
    if (locked > 0) return { ok: false, error: "Too many failed attempts. This account is temporarily locked.", lockedMs: locked };

    const u = loadUsers().find((x) => x.email.toLowerCase() === em);
    const bad = { ok: false as const, error: "Incorrect email or password." }; // never reveal which one
    if (!u) { recordFail("login:" + em); pushLog("Sign-in failed", em + " — unknown account"); return bad; }

    const attemptHash = hashPassword(password, u.salt);
    if (attemptHash !== u.hash) {
      const l = recordFail("login:" + em);
      pushLog("Sign-in failed", em + " — wrong password");
      if (l.until > Date.now()) {
        return { ok: false, error: `Too many failed attempts — locked for ${SEC.loginLockMinutes} minutes.`, lockedMs: l.until - Date.now() };
      }
      return { ...bad, error: `Incorrect email or password. ${SEC.loginMaxAttempts - (readLock("login:" + em).fails)} attempt(s) left before a ${SEC.loginLockMinutes}-minute lock.` };
    }

    clearLock("login:" + em);
    const now = Date.now();
    const s: Session = {
      token: randomToken(16), email: u.email, remember,
      issuedAt: now,
      expiresAt: now + (remember ? SEC.sessionHoursRemembered : SEC.sessionHours) * 3600_000,
    };
    writeSession(s, remember);
    setSession(s);
    setUser({ id: u.id, name: u.name, email: u.email, phone: u.phone, createdAt: u.createdAt });
    pushLog("Signed in", u.email + (remember ? " (remembered device)" : ""));
    return { ok: true };
  }, [lockedMsFor]);

  const signup: AuthContextValue["signup"] = useCallback((input) => {
    const name = clamp01(input.name, 60);
    const email = input.email.trim().toLowerCase();
    const phone = normalizeSLPhone(input.phone);
    if (!isName(name)) return { ok: false, error: "Enter your real full name (letters only, 2–60 characters)." };
    if (!isEmail(email)) return { ok: false, error: "Enter a valid email address." };
    if (!phone) return { ok: false, error: "Enter a valid Sri Lankan mobile (07X XXX XXXX)." };
    if (!passwordScore(input.password).acceptable)
      return { ok: false, error: `Password needs ${SEC.pwMinLength}+ chars with upper/lowercase letters and a number.` };
    if (loadUsers().some((x) => x.email.toLowerCase() === email)) return { ok: false, error: "An account with this email already exists — sign in instead." };

    const salt = randomToken(12);
    const u: StoredUser = {
      id: "U-" + randomToken(8).toUpperCase(), name, email, phone: phone as string,
      salt, hash: hashPassword(input.password, salt), createdAt: new Date().toISOString(),
    };
    const users = loadUsers(); users.push(u); saveUsers(users);
    pushLog("Account created", email);
    const r = login(email, input.password, false);
    return r.ok ? { ok: true } : { ok: false, error: "Account created — please sign in." };
  }, [login]);

  const logout = useCallback((reason?: string) => {
    if (session) pushLog("Signed out", session.email);
    writeSession(null, false);
    setSession(null);
    setUser(null);
    if (reason) pushLog("Session ended", reason);
  }, [session]);

  const changePassword: AuthContextValue["changePassword"] = useCallback((current, next) => {
    if (!user) return { ok: false, error: "Not signed in." };
    const users = loadUsers();
    const u = users.find((x) => x.email === user.email);
    if (!u) return { ok: false, error: "Account not found." };
    if (hashPassword(current, u.salt) !== u.hash) { pushLog("Password change failed", user.email); return { ok: false, error: "Your current password is incorrect." }; }
    if (!passwordScore(next).acceptable) return { ok: false, error: "New password doesn't meet the requirements." };
    u.salt = randomToken(12);
    u.hash = hashPassword(next, u.salt);
    saveUsers(users);
    pushLog("Password changed", user.email);
    return { ok: true };
  }, [user]);

  const deleteAccount: AuthContextValue["deleteAccount"] = useCallback((password) => {
    if (!user) return { ok: false, error: "Not signed in." };
    const users = loadUsers();
    const u = users.find((x) => x.email === user.email);
    if (!u) return { ok: false, error: "Account not found." };
    if (hashPassword(password, u.salt) !== u.hash) return { ok: false, error: "Password incorrect — account kept." };
    saveUsers(users.filter((x) => x.email !== user.email));
    pushLog("Account deleted", user.email);
    logout();
    return { ok: true };
  }, [user, logout]);

  const value = useMemo<AuthContextValue>(() => ({
    user, ready, session, login, signup, logout, changePassword, deleteAccount, lockedMsFor,
  }), [user, ready, session, login, signup, logout, changePassword, deleteAccount, lockedMsFor]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
