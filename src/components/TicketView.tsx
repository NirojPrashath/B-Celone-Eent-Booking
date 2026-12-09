// Ticket render + share/download/print actions (used by Confirmation, Ticket, Reservations).
import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  BadgeCheck, CalendarPlus, Crown, Download, MessageCircle, Printer, Share2, ShieldCheck, ShieldAlert,
} from "lucide-react";
import { EVENT, money, TIERS, WA_NUMBER } from "../lib/config";
import { downloadTicketPdf } from "../lib/pdf";
import type { VerifiedReservation } from "../lib/store";
import { toast } from "./ui";
import { pushLog } from "../lib/auth";

export function waLink(r: { id: string; name: string; tier: string; qty: number; total: number }): string {
  const msg = [
    "Hello B-Ceylon Entertainment!",
    "",
    "My Vol. 2 booking:",
    `• Booking ID: ${r.id}`,
    `• Name: ${r.name}`,
    `• Tier: ${r.tier} × ${r.qty}`,
    `• Total: ${money(r.total)}`,
    "",
    "Confirming my reservation.",
  ].join("\n");
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

const QrCanvas: React.FC<{ code: string }> = ({ code }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) QRCode.toCanvas(ref.current, code, { width: 114, margin: 0, errorCorrectionLevel: "M" }).catch(() => { /* leave empty box */ });
  }, [code]);
  return <canvas ref={ref} width={114} height={114} aria-label={`QR code for booking ${code}`} />;
};

export const TicketCard: React.FC<{ r: VerifiedReservation }> = ({ r }) => {
  const t = TIERS[r.tier] ?? TIERS["Phase One"];
  return (
    <article className={`ticket ${t.category.toLowerCase()}`}>
      <div className="ticket-main">
        <div className="ticket-brand">
          <div>
            <div className="pill">B-CEYLON ENTERTAINMENT</div>
            <h1>{EVENT.name}</h1>
            <div className="muted">{EVENT.venue}</div>
          </div>
          <div style={{ textAlign: "right", display: "grid", gap: 8, justifyItems: "end" }}>
            {t.category === "VIP" && <span className="crown"><Crown size={15} /> VIP</span>}
            <span className={`status ${r.status}`}>
              {r.status === "confirmed" ? <BadgeCheck size={12} /> : null}{r.status}
            </span>
            {r.paymentRef && <span className="pill green" title={`Paid online • ref ${r.paymentRef}`}><ShieldCheck size={11} /> PAID {r.paymentLast4 ? `• ${r.paymentBrand} ${r.paymentLast4}` : ""}</span>}
            {r.tampered && <span className="pill rose" title="This record was modified outside the app — treat with suspicion"><ShieldAlert size={11} /> TAMPERED</span>}
          </div>
        </div>
        <div className="ticket-grid">
          <div><span>Attendee</span><b>{r.name}</b></div>
          <div><span>Date</span><b>{EVENT.date}</b></div>
          <div><span>Time</span><b>{EVENT.time}</b></div>
          <div><span>Seat / Section</span><b>{r.section}</b></div>
          <div><span>Category</span><b>{t.category}</b></div>
          <div><span>Quantity</span><b>{r.qty}</b></div>
          <div><span>Order</span><b style={{ wordBreak: "break-all" }}>{r.id}</b></div>
          <div><span>Total</span><b>{money(r.total)}</b></div>
        </div>
      </div>
      <div className="ticket-side">
        <div className="qr"><QrCanvas code={r.id} /></div>
        <div className="barcode" aria-label="Barcode" />
        <small className="muted">Scan at entry</small>
      </div>
    </article>
  );
};

export const TicketActions: React.FC<{ r: VerifiedReservation }> = ({ r }) => {
  const [busy, setBusy] = useState(false);

  const onPdf = async () => {
    setBusy(true);
    try { await downloadTicketPdf(r); toast("PDF ticket downloaded.", "ok"); }
    catch { toast("Could not build the PDF — try again.", "err"); }
    finally { setBusy(false); }
  };

  const onShare = async () => {
    const text = `${EVENT.name} — ${r.id}\n${EVENT.date} • ${EVENT.time}\n${r.qty} × ${r.tier}\n${money(r.total)}`;
    const url = location.origin + location.pathname + "#/ticket/" + encodeURIComponent(r.id);
    if (navigator.share) {
      try { await navigator.share({ title: "B-Ceylon Reservation", text, url }); } catch { /* user cancelled */ }
    } else {
      try { await navigator.clipboard.writeText(text + "\n" + url); toast("Reservation copied to clipboard.", "ok"); }
      catch { toast("Clipboard blocked by the browser.", "err"); }
    }
  };

  const onCal = () => {
    const href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(EVENT.name)}&dates=${EVENT.calendarStart}/${EVENT.calendarEnd}&details=${encodeURIComponent("Reservation " + r.id + " • " + r.section)}&location=${encodeURIComponent(EVENT.venue)}`;
    window.open(href, "_blank", "noopener");
  };

  const onPrint = () => { pushLog("Ticket printed", r.id); window.print(); };

  return (
    <div className="actions-row" style={{ marginTop: 18 }}>
      <a className="btn primary" href={waLink(r)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Confirm on WhatsApp</a>
      <button className="btn primary" onClick={onPdf} disabled={busy}><Download size={16} /> {busy ? "Building…" : "Download PDF"}</button>
      <button className="btn ghost" onClick={onPrint}><Printer size={16} /> Print</button>
      <button className="btn ghost" onClick={onShare}><Share2 size={16} /> Share</button>
      <button className="btn ghost" onClick={onCal}><CalendarPlus size={16} /> Add to calendar</button>
    </div>
  );
};
