// Ticket details — full gate slip + actions by route id.
import React from "react";
import { useParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { TicketActions, TicketCard } from "../components/TicketView";
import { Btn, Notice } from "../components/ui";

const Ticket: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { findReservation } = useStore();
  const r = findReservation(id ? decodeURIComponent(id) : null);

  return (
    <main className="section"><div className="wrap">
      <h2 style={{ textAlign: "left" }}>TICKET DETAILS</h2>
      {!r ? (
        <div className="empty">Ticket not found on this device.<br /><Btn to="/reservations" variant="primary" style={{ marginTop: 14 }}>Open reservations</Btn></div>
      ) : (
        <>
          <TicketCard r={r} />
          <TicketActions r={r} />
          <div style={{ height: 12 }} />
          <Notice className="noprint">Present the QR code and a valid ID (21+) at the gate. Entry opens 6:30 PM.</Notice>
        </>
      )}
    </div></main>
  );
};

export default Ticket;
