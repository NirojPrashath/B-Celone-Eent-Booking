// Shared UI primitives — buttons, fields, toasts, notices, motion wrappers.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, CheckCircle2, Eye, EyeOff, Info, Loader2, LucideIcon, TriangleAlert,
} from "lucide-react";
import { cn } from "../utils/cn";
import { passwordScore } from "../lib/security";

/* ------------------------------ toasts ------------------------------ */
type Tone = "ok" | "err" | "info";
interface ToastItem { id: number; msg: string; tone: Tone }
let pushToast: ((msg: string, tone: Tone) => void) | null = null;
export function toast(msg: string, tone: Tone = "info") { pushToast?.(msg, tone); }

export const ToastHost: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    pushToast = (msg, tone) => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s, { id, msg, tone }].slice(-3));
      window.setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 4200);
    };
    return () => { pushToast = null; };
  }, []);
  return (
    <div className="toast-host" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cn("toast", t.tone)}>
          {t.tone === "ok" ? <CheckCircle2 size={17} color="var(--green)" /> : t.tone === "err" ? <TriangleAlert size={17} color="var(--red)" /> : <Info size={17} color="var(--cyan)" />}
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
};

/* ------------------------------ buttons ------------------------------ */
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  to?: string;
  variant?: "primary" | "ghost" | "danger";
  size?: "small" | "normal";
  icon?: LucideIcon;
  loading?: boolean;
}
export const Btn: React.FC<BtnProps> = ({ to, variant = "ghost", size = "normal", icon: Icon, loading, className, children, style, ...rest }) => {
  const cls = cn("btn", variant, size === "small" && "small", className);
  const inner = (
    <>
      {loading ? <Loader2 size={16} className="animate-spin" /> : Icon && <Icon size={16} />}
      {children}
    </>
  );
  if (to) return <Link to={to} className={cls} style={style}>{inner}</Link>;
  return (
    <button className={cls} style={style} disabled={loading || rest.disabled} {...rest}>{inner}</button>
  );
};

/* ------------------------------ notices ------------------------------ */
export const Notice: React.FC<{ tone?: "info" | "warn" | "amber" | "ok"; icon?: LucideIcon; children: React.ReactNode; className?: string }> = ({ tone = "info", icon, children, className }) => {
  const Icon = icon ?? (tone === "warn" ? AlertTriangle : tone === "ok" ? CheckCircle2 : Info);
  return (
    <div className={cn("notice", tone !== "info" && tone, className)}>
      <Icon size={16} />
      <div>{children}</div>
    </div>
  );
};

/* ------------------------------ form field ------------------------------ */
export const Field: React.FC<{
  label: string; icon?: LucideIcon; error?: string; hint?: string; full?: boolean; children: React.ReactNode;
}> = ({ label, icon: Icon, error, hint, full, children }) => (
  <div className={cn("field", full && "full")}>
    <label>{Icon && <Icon size={13} />} {label}</label>
    {children}
    {error ? <span className="error" style={{ minHeight: 0 }}><AlertTriangle size={12} />{error}</span>
      : hint ? <span className="hint">{hint}</span> : null}
  </div>
);

/* --------------------- password input + strength --------------------- */
export const PasswordInput: React.FC<{
  id: string; value: string; onChange: (v: string) => void; placeholder?: string; autoComplete?: string; invalid?: boolean;
}> = ({ id, value, onChange, placeholder, autoComplete = "current-password", invalid }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="inwrap">
      <input
        id={id} type={show ? "text" : "password"} value={value} required
        onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        autoComplete={autoComplete} className={invalid ? "bad" : ""} maxLength={72}
        style={{ paddingRight: 44 }}
      />
      <button type="button" className="eyebtn" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
};

const METER_COLORS = ["#fb7185", "#fb7185", "#f5c451", "#22d3ee", "#34d399"];
const METER_LABELS = ["Very weak", "Weak", "Okay", "Strong", "Excellent"];
export const StrengthMeter: React.FC<{ password: string; showRules?: boolean }> = ({ password, showRules = true }) => {
  const s = passwordScore(password);
  if (!password) return null;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div className="meter"><div style={{ width: `${(s.score / 4) * 100}%`, background: METER_COLORS[s.score] }} /></div>
      <div style={{ fontSize: 11.5, color: METER_COLORS[s.score], fontWeight: 700 }}>{METER_LABELS[s.score]}</div>
      {showRules && (
        <div className="pwrules">
          {s.checks.map((c) => (
            <span key={c.label} className={c.ok ? "ok" : ""}>
              <CheckCircle2 size={12} /> {c.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/* ------------------------- scroll reveal wrapper ------------------------- */
export const Reveal: React.FC<{ children: React.ReactNode; className?: string; as?: "div" | "section" | "article" }> = ({ children, className, as = "div" }) => {
  const Tag = as as "div";
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.classList.add("show"); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("show"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={cn("reveal", className)}>{children}</Tag>;
};

/* ------------------------------ tilt card ------------------------------ */
export const Tilt: React.FC<{ children: React.ReactNode; className?: string; still?: boolean; max?: number }> = ({ children, className, still, max = 5 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = useCallback((e: React.PointerEvent) => {
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(1100px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-2px)`;
    el.style.setProperty("--mx", x * 100 + "%");
    el.style.setProperty("--my", y * 100 + "%");
  }, [still, max]);
  const onLeave = useCallback(() => {
    const el = ref.current; if (!el) return;
    el.style.transform = "";
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "50%");
  }, []);
  return (
    <div ref={ref} data-tilt className={className} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
};

export const Spinner: React.FC<{ size?: number }> = ({ size = 18 }) => <Loader2 size={size} className="animate-spin" />;
