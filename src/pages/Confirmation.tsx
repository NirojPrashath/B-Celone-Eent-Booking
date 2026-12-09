// Confirmation — success state, ticket + actions.
import React from "react";
import { useSearchParams } from "react-router-dom";
import { Check, ListChecks, ShieldAlert } from "lucide-react";
import { useStore } from "../lib/store";
import { TicketActions, TicketCard } from "../components/TicketView";
import { Btn, Notice } from "../components/ui";

const Confirmation: React.FC = () => {
  const [params] = useSearchParams();
  const { findReservation } = useStore();
  const r = findReservation(params.get("id"));

  return (
    <main className="section"><div className="wrap">
      <h2 style={{ textAlign: "left" }}>YOU'RE IN.</h2>
      {!r ? (
        <div className="empty">Reservation not found.<br /><Btn to="/select" variant="primary" style={{ marginTop: 14 }}>Book a ticket</Btn></div>
      ) : (
        <>
          <div className="success">
            <div className="big"><Check size={44} strokeWidth={3} /></div>
            <h1>Reservation confirmed</h1>
            <p className="muted">Your booking <b style={{ color: "var(--cyan)" }}>{r.id}</b> is safely stored{r.remote ? " in the B-Ceylon system" : " on this device"}{r.paymentRef ? ` — paid online (${r.paymentRef})` : ""}.</p>
          </div>
          <div style={{ height: 20 }} />
          {!r.remote && (
            <Notice tone="amber" icon={ShieldAlert} className="noprint" >
              <b>Device-only booking</b> — saved in this browser, NOT synced to the crew Sheet. Reconnect the booking server for live inventory.
            </Notice>
          )}
          <div style={{ height: 16 }} />
          <TicketCard r={r} />
          <TicketActions r={r} />
          <div className="actions-row" style={{ marginTop: 10 }}>
            <Btn to="/reservations" variant="ghost" icon={ListChecks}>My reservations</Btn>
          </div>
          <div style={{ height: 12 }} />
          <Notice className="noprint">
            <b>Download PDF</b> saves a themed ticket file instantly — re-download anytime. Tap <b>Confirm on WhatsApp</b> so the crew can lock in your payment + entry.
          </Notice>
        </>
      )}
    </div></main>
  );
};

export default Confirmation;
