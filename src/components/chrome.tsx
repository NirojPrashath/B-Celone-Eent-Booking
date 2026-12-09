// Site chrome — nav, footer, global motion layer, brand icons.
import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ArrowUp, CalendarDays, Compass, Disc3, LogIn, LogOut, Mail, Menu, Ticket, UserRound,
} from "lucide-react";
import { ORG_EMAIL, WA_NUMBER } from "../lib/config";
import { useAuth } from "../lib/auth";
import { useStore } from "../lib/store";
import { cn } from "../utils/cn";

/* ------------------------------ brand svgs ------------------------------ */
export const FacebookIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);
export const InstagramIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
  </svg>
);
export const YoutubeIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);
export const TikTokIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
  </svg>
);
export const WhatsAppIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

/* ------------------------------ nav ------------------------------ */
export const Nav: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { backend } = useStore();
  const nav = useNavigate();
  const close = () => setOpen(false);
  const NL = ({ to, children, end }: { to: string; children: React.ReactNode; end?: boolean }) => (
    <NavLink to={to} end={end} onClick={close} className={({ isActive }) => (isActive ? "active" : "")}>{children}</NavLink>
  );
  return (
    <nav className="nav">
      <div className="wrap navin">
        <Link className="logo" to="/">
          <img src="/photos/logo-cube.jpg" alt="B-Ceylon" />
          <span>B-CEYLON ENTERTAINMENT<b>.</b></span>
        </Link>
        <div className={cn("links", open && "open")}>
          <NL to="/" end><Compass size={15} /> Discover</NL>
          <NL to="/event"><CalendarDays size={15} /> Event</NL>
          <NL to="/reservations"><Ticket size={15} /> Reservations</NL>
          <span
            className="pill"
            title={backend === "live" ? "Connected to the live booking sheet" : backend === "demo" ? "Demo mode — bookings stay on this device" : "Booking server unreachable — offline fallback"}
            style={{ marginLeft: 4, cursor: "default", ...(backend === "live" ? {} : backend === "demo" ? { background: "rgba(245,196,81,.1)", color: "var(--gold)", borderColor: "rgba(245,196,81,.25)" } : { background: "rgba(251,113,133,.1)", color: "var(--red)", borderColor: "rgba(251,113,133,.25)" }) }}
          >
            <Disc3 size={12} /> {backend === "live" ? "LIVE" : backend === "demo" ? "DEMO" : "OFFLINE"}
          </span>
          {user ? (
            <>
              <NavLink to="/account" onClick={close} className={({ isActive }) => cn("userchip", isActive && "active")} style={{ marginLeft: 4 }}>
                <UserRound size={14} /> <span>{user.name.split(" ")[0]}</span>
              </NavLink>
              <button className="btn ghost small" style={{ marginLeft: 4 }} onClick={() => { logout(); toast("Signed out.", "ok"); nav("/"); }}>
                <LogOut size={14} /> Sign out
              </button>
            </>
          ) : (
            <NavLink to="/login" onClick={close} className={({ isActive }) => cn(isActive && "active")} style={{ marginLeft: 4 }}>
              <LogIn size={15} /> Sign in
            </NavLink>
          )}
          <Link className="btn primary small" style={{ marginLeft: 4 }} to="/select" onClick={close}>Book tickets</Link>
        </div>
        <button className="hamb" aria-label="Open menu" onClick={() => setOpen((o) => !o)}><Menu /></button>
      </div>
    </nav>
  );
};

// local toast import (declared late to keep the nav tidy)
import { toast } from "./ui";

/* ------------------------------ footer ------------------------------ */
export const Footer: React.FC = () => (
  <footer className="footer">
    <div className="wrap fin-grid">
      <div>
        <Link className="logo" to="/">
          <img src="/photos/logo-cube.jpg" alt="B-Ceylon" />
          <span>B-CEYLON ENTERTAINMENT<b>.</b></span>
        </Link>
        <p className="muted" style={{ margin: "12px 0", maxWidth: 320 }}>
          Tamil DJ nights from Badulla, Sri Lanka. Vol. 2 lands on New Year's Eve — secure accounts, live seats, QR gate entry.
        </p>
        <div className="socials">
          <a href="https://www.facebook.com/share/19R7tM9ejt/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><FacebookIcon size={18} /></a>
          <a href="https://www.instagram.com/bceylonentertainment" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon size={18} /></a>
          <a href="https://www.tiktok.com/@b.ceylon.events" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><TikTokIcon /></a>
          <a href="https://www.youtube.com/@BCeylonEntertainment" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><YoutubeIcon size={18} /></a>
          <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WhatsAppIcon /></a>
          <a href={`mailto:${ORG_EMAIL}`} aria-label="Email"><Mail size={18} /></a>
        </div>
      </div>
      <div className="fin-links">
        <h4>EXPLORE</h4>
        <Link to="/">Discover</Link>
        <Link to="/event">Vol. 2 — NYE</Link>
        <Link to="/#gallery">OG Sambavam Recap</Link>
        <Link to="/reservations">My Reservations</Link>
      </div>
      <div className="fin-links">
        <h4>BOOK &amp; CONTACT</h4>
        <Link to="/select"><Ticket size={14} /> Book Tickets</Link>
        <Link to="/login"><LogIn size={14} /> Sign in / Create account</Link>
        <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={14} /> WhatsApp: +94 70 174 2032</a>
        <a href={`mailto:${ORG_EMAIL}`}><Mail size={14} /> {ORG_EMAIL}</a>
        <span className="muted">Badulla, Sri Lanka • 21+</span>
      </div>
    </div>
    <div className="fin-bottom">© 2026 B-Ceylon Entertainment • Photos: Venus Studio • Vol. 2 — the finale experience</div>
  </footer>
);

/* ------------------- global motion layer (progress, top) ------------------- */
export const GlobalFx: React.FC = () => {
  const [showTop, setShowTop] = useState(false);
  const progRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(pointer: fine)").matches;
    const onScroll = () => {
      const max = document.body.scrollHeight - window.innerHeight;
      if (progRef.current) progRef.current.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
      setShowTop(window.scrollY > 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    let mm: ((e: PointerEvent) => void) | null = null;
    let magnetic: HTMLElement | null = null;
    if (fine && !reduce) {
      mm = (e: PointerEvent) => {
        document.documentElement.style.setProperty("--pointer-x", e.clientX + "px");
        document.documentElement.style.setProperty("--pointer-y", e.clientY + "px");
        const b = (e.target as HTMLElement | null)?.closest?.(".btn") as HTMLElement | null;
        if (b !== magnetic) { if (magnetic) magnetic.style.transform = ""; magnetic = b; }
        if (magnetic) {
          const r = magnetic.getBoundingClientRect();
          const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
          magnetic.style.transform = `translate3d(${x * 0.16}px, ${y * 0.16}px, 0) scale(1.035)`;
        }
      };
      document.addEventListener("pointermove", mm, { passive: true });
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (mm) document.removeEventListener("pointermove", mm);
    };
  }, []);

  return (
    <>
      <div ref={progRef} className="progress" aria-hidden="true" />
      <button
        className={cn("to-top", showTop && "show")} aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      >
        <ArrowUp size={18} />
      </button>
    </>
  );
};
