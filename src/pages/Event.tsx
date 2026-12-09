// Event page — countdown, story card, venue/lineup/entry info.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Music, PartyPopper, ShieldCheck, Sparkles, TicketCheck } from "lucide-react";
import { NEXT_EVENT } from "../lib/config";
import { Reveal, Tilt } from "../components/ui";
import { YoutubeIcon } from "../components/chrome";

function useCountdown(target: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const diff = target.getTime() - now;
  return useMemo(() => ({
    live: diff <= 0,
    d: Math.max(0, Math.floor(diff / 864e5)),
    h: Math.max(0, Math.floor(diff / 36e5) % 24),
    m: Math.max(0, Math.floor(diff / 6e4) % 60),
    s: Math.max(0, Math.floor(diff / 1e3) % 60),
  }), [diff]);
}

const pad = (n: number) => String(n).padStart(2, "0");

const INFO = [
  { icon: MapPin, title: "Venue", lines: ["Secret venue • Badulla, Sri Lanka", "Location drops to ticket holders on 30 Dec via WhatsApp + email."] },
  { icon: Music, title: "Lineup", lines: ["DJ Mins • Rythamocracy • DJ Buddy • Kevin", "+ surprise guests. The same crew that shut down OG Sambavam."] },
  { icon: ShieldCheck, title: "Entry", lines: ["21+ • valid ID • BYOB", "Your QR ticket is your entry — screenshot it. Security screening at the gate."] },
  { icon: Sparkles, title: "Good to know", lines: ["Rs. 1,500 redeemable on every regular ticket.", "Keep your reservation number — it's your key for support, changes + cancellations."] },
];

const Event: React.FC = () => {
  const cd = useCountdown(NEXT_EVENT);
  return (
    <main className="section"><div className="wrap">
      <span className="eyebrow"><PartyPopper size={13} /> Event details • 21+ adults only</span>
      <h2 style={{ textAlign: "left", marginTop: 18 }}>B-CEYLON ENTERTAINMENT<br />VOL. 2</h2>

      <Reveal className="cd-box">
        {cd.live ? (
          <div className="cd-live"><strong>WE'RE LIVE</strong><span>Happy New Year from B-Ceylon!</span></div>
        ) : (
          <>
            <p>Vol. 2 drops in</p>
            <div className="cd-grid">
              <div><strong>{cd.d}</strong><span>Days</span></div>
              <div><strong>{pad(cd.h)}</strong><span>Hours</span></div>
              <div><strong>{pad(cd.m)}</strong><span>Mins</span></div>
              <div><strong>{pad(cd.s)}</strong><span>Secs</span></div>
            </div>
          </>
        )}
      </Reveal>

      <div className="event-grid">
        <Tilt className="card event" still={false}>
          <div style={{ position: "absolute", inset: 0, zIndex: -1, background: "linear-gradient(180deg, rgba(5,5,11,.25), rgba(5,5,11,.9))", }} />
          <img src="/photos/hero-crowd.jpg" alt="" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: -2 }} />
          <Reveal>
            <span className="date">31 DECEMBER 2026 • 7:00 PM (GATES 6:30 PM)</span>
            <h3>NEW YEAR'S EVE. OUR FLOOR.</h3>
            <p>OG Sambavam was the warm-up. Vol. 2 takes over a secret Badulla venue on NYE — same crew, bigger production, zero mercy on the dance floor.</p>
            <div className="actions" style={{ justifyContent: "flex-start", marginTop: 8 }}>
              <Link className="btn primary" to="/select"><TicketCheck size={16} /> Select tickets</Link>
              <a className="btn ghost" href="https://www.youtube.com/@BCeylonEntertainment" target="_blank" rel="noopener noreferrer"><YoutubeIcon /> Aftermovie</a>
            </div>
          </Reveal>
        </Tilt>
        <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
          {INFO.map((c) => (
            <Tilt key={c.title} className="card">
              <Reveal>
                <div className="iconbox" style={{ marginBottom: 10 }}><c.icon size={22} /></div>
                <h3 style={{ marginTop: 0 }}>{c.title}</h3>
                {c.lines.map((l, i) => <p key={i} className="muted">{l}</p>)}
              </Reveal>
            </Tilt>
          ))}
        </div>
      </div>
    </div></main>
  );
};

export default Event;
