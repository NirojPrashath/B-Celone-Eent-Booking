// Home — hero, why-us, featured event, OG Sambavam recap gallery.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera, ChevronLeft, ChevronRight, Disc3, Gem, Handshake, Hotel, Recycle,
  ShieldCheck, Smartphone, Sparkles, TicketCheck, X,
} from "lucide-react";
import { EVENT, GALLERY } from "../lib/config";
import { Reveal, Tilt } from "../components/ui";
import { YoutubeIcon, FacebookIcon } from "../components/chrome";

const WHY = [
  { icon: Disc3, title: "Real Tamil DJ nights", body: "DJ Mins, Rythamocracy, DJ Buddy & Kevin — the crew that shut down OG Sambavam." },
  { icon: TicketCheck, title: "Tickets with perks", body: "Rs. 1,500 redeemable on every regular ticket. VIP decks with seating + meet the DJs." },
  { icon: Smartphone, title: "Book in a minute", body: "Pick a tier, get your QR ticket instantly, confirm on WhatsApp. Flash it at the gate." },
];

const STATS: [string, string][] = [
  ["300", "Ravers at OG Sambavam"],
  ["4", "DJs on stage"],
  ["3", "Photo albums out"],
  ["05.09.26", "A night to remember"],
];

const SPONSORS = [
  { icon: Camera, label: "Venus Studio (Media)" },
  { icon: Sparkles, label: "Vetro Code (Creative)" },
  { icon: Hotel, label: "Alora Resort (Venue)" },
  { icon: Recycle, label: "Dharma's Recycling" },
  { icon: ShieldCheck, label: "Loyal Guardian" },
  { icon: Gem, label: "Praveenaa Jewelleries" },
];

const Hero: React.FC = () => {
  const heroRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  // parallax depth: copy, orbs, rings drift at different speeds
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
    const orbs = [...hero.querySelectorAll<HTMLElement>(".orb")];
    const rings = [...hero.querySelectorAll<HTMLElement>(".hero-ring")];
    const onMove = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      if (copyRef.current) copyRef.current.style.transform = `translate3d(${x * 14}px, ${y * 10}px, 0)`;
      orbs.forEach((o, i) => { const d = (i + 1) * 16; o.style.translate = `${-x * d}px ${-y * d}px`; });
      rings.forEach((g, i) => { const d = (i + 1) * 8; g.style.translate = `${x * d}px ${y * d}px`; });
    };
    const onLeave = () => {
      if (copyRef.current) copyRef.current.style.transform = "";
      orbs.forEach((o) => (o.style.translate = ""));
      rings.forEach((g) => (g.style.translate = ""));
    };
    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", onLeave);
    return () => { hero.removeEventListener("pointermove", onMove); hero.removeEventListener("pointerleave", onLeave); };
  }, []);

  // scroll-reactive floor grid
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onScroll = () => hero.style.setProperty("--hero-scroll", Math.min(window.scrollY, window.innerHeight) * 0.15 + "px");
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="hero" ref={heroRef}>
      <div className="orb o1" /><div className="orb o2" /><div className="orb o3" />
      <div className="hero-grid" /><div className="hero-ring hero-ring-one" /><div className="hero-ring hero-ring-two" /><div className="hero-noise" />
      <div className="hero-copy" ref={copyRef}>
        <span className="eyebrow"><Sparkles size={13} /> Tamil DJ Party • Badulla • 31 Dec 2026</span>
        <h1>OWN<br />THE<br />NIGHT</h1>
        <p>OG Sambavam packed Alora Resort with 300 ravers. Vol. 2 lands on New Year's Eve — bigger sound, deeper visuals, your crew on the dance floor.</p>
        <div className="actions">
          <Link className="btn primary" to="/event">Explore Vol. 2</Link>
          <Link className="btn ghost" to="/select"><TicketCheck size={16} /> Choose tickets</Link>
        </div>
        <div className="hero-card">
          <Tilt className="stage">
            <div className="stage-bg" style={{ backgroundImage: "url(/photos/crowd-blue.jpg)" }} />
            <div className="stage-inner">
              <div>
                <span className="pill">B-CEYLON VOL. 2 • NYE EDITION</span>
                <div className="stage-title">IMMERSIVE<br />AFTER DARK</div>
              </div>
              <div className="stage-meta"><span>31 DEC 2026</span><span>7:00 PM • BADULLA • 21+</span></div>
            </div>
          </Tilt>
        </div>
      </div>
    </section>
  );
};

const Lightbox: React.FC<{ index: number | null; onClose: () => void; onStep: (d: number) => void }> = ({ index, onClose, onStep }) => {
  useEffect(() => {
    if (index === null) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [index, onClose, onStep]);

  if (index === null) return null;
  const item = GALLERY[index];
  return (
    <div className="lb open" role="dialog" aria-modal="true" aria-label="Gallery lightbox" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <button className="lb-x" aria-label="Close" onClick={onClose}><X size={20} /></button>
      <button className="lb-p" aria-label="Previous" onClick={(e) => { e.stopPropagation(); onStep(-1); }}><ChevronLeft size={22} /></button>
      <figure>
        <img src={item.src} alt={item.cap} />
        <figcaption>{item.cap}</figcaption>
      </figure>
      <button className="lb-n" aria-label="Next" onClick={(e) => { e.stopPropagation(); onStep(1); }}><ChevronRight size={22} /></button>
    </div>
  );
};

const Home: React.FC = () => {
  const [lb, setLb] = useState<number | null>(null);
  const step = useCallback((d: number) => setLb((i) => (i === null ? 0 : (i + d + GALLERY.length) % GALLERY.length)), []);

  // scroll to #gallery when loaded with that hash
  useEffect(() => {
    if (location.hash.includes("gallery")) document.getElementById("gallery")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <main>
      <Hero />

      <section className="section"><div className="wrap">
        <h2>WHY B-CEYLON ENTERTAINMENT</h2>
        <p className="lead">One crew, one floor, zero skips — this is how Badulla parties.</p>
        <div className="grid3">
          {WHY.map((w) => (
            <Tilt key={w.title} className="card">
              <Reveal>
                <div className="iconbox"><w.icon size={24} /></div>
                <h3>{w.title}</h3>
                <p className="muted">{w.body}</p>
              </Reveal>
            </Tilt>
          ))}
        </div>
      </div></section>

      <section className="section" id="featured"><div className="wrap">
        <h2>NEXT UP</h2>
        <p className="lead">One night. One floor. End 2026 the B-Ceylon Entertainment way.</p>
        <div className="grid3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", maxWidth: 560, margin: "0 auto" }}>
          <Tilt className="card">
            <Reveal>
              <span className="pill">31 DEC 2026 • NYE • 21+</span>
              <h3>{EVENT.name}</h3>
              <p className="muted">{EVENT.date} • {EVENT.time}<br />{EVENT.venue}</p>
              <p>New Year's Eve at a secret Badulla venue. 4 DJs, immersive visuals, premium tables — OG Sambavam was just the warm-up.</p>
              <Link className="btn primary" to="/event" style={{ marginTop: 10 }}>Explore event</Link>
            </Reveal>
          </Tilt>
        </div>
      </div></section>

      <section className="section" id="gallery"><div className="wrap">
        <h2>OG SAMBAVAM — THE RECAP</h2>
        <p className="lead">05 Sep 2026 • Alora Resort, Badulla • nearly 300 ravers — relive it below. Tap any photo for fullscreen.</p>
        <Reveal className="stats-row">
          {STATS.map(([n, l]) => <div key={l}><strong>{n}</strong><span>{l}</span></div>)}
        </Reveal>
        <div className="g-grid">
          {GALLERY.map((g, i) => (
            <button key={i} className="g-item" onClick={() => setLb(i)} aria-label={`Open photo: ${g.cap}`}>
              <img src={g.src} alt={g.cap} loading="lazy" />
              <figcaption>{g.cap}</figcaption>
            </button>
          ))}
        </div>
        <div className="actions" style={{ marginTop: 28 }}>
          <a className="btn primary" href="https://www.youtube.com/@BCeylonEntertainment" target="_blank" rel="noopener noreferrer"><YoutubeIcon /> Watch Aftermovie</a>
          <a className="btn ghost" href="https://www.facebook.com/share/19R7tM9ejt/" target="_blank" rel="noopener noreferrer"><FacebookIcon /> Photo Albums</a>
          <a className="btn ghost" href={`https://wa.me/94701742032`} target="_blank" rel="noopener noreferrer"><Handshake size={16} /> Partner with us</a>
        </div>
        <div className="sp-chips">
          {SPONSORS.map((s) => <span key={s.label}><s.icon size={14} /> {s.label}</span>)}
        </div>
      </div></section>

      <Lightbox index={lb} onClose={() => setLb(null)} onStep={step} />
    </main>
  );
};

export default Home;
