// Reservations — list, integrity badges, remote/local cancel.
import React, { useState } from "react";
import { Eye, ListX, ShieldAlert, Smartphone, TriangleAlert } from "lucide-react";
import { EVENT, money } from "../lib/config";
import { useStore, VerifiedReservation } from "../lib/store";
import { Btn, Notice, toast } from "../components/ui";

const Row: React.FC<{ r: VerifiedReservation; onCancel: (r: VerifiedReservation) => Promise<void> }> = ({ r, onCancel }) => {
  const [busy, setBusy] = useState(false);
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <div>
          <span className="pill">{r.id}</span>
          {r.tampered && <span className="pill rose" style={{ marginLeft: 6 }}><ShieldAlert size={11} /> TAMPERED</span>}
          <h3 style={{ margin: "9px 0 0" }}>{EVENT.name}</h3>
          <div className="muted" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
            {r.qty} × {r.tier} • {money(r.total)}
            {r.paymentRef && <> • paid online</>}
            {!r.remote && <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>• <Smartphone size={12} /> device-only</span>}
          </div>
        </div>
        <span className={`status ${r.status}`}>{r.status}</span>
      </div>
      <div className="actions-row" style={{ marginTop: 14 }}>
        <Btn to={`/ticket/${encodeURIComponent(r.id)}`} variant="primary" size="small" icon={Eye}>View ticket</Btn>
        <Btn variant="ghost" size="small" icon={ListX} loading={busy} disabled={r.status === "cancelled" || r.tampered}
          onClick={async () => { setBusy(true); await onCancel(r); setBusy(false); }}>
          Cancel
        </Btn>
      </div>
    </div>
  );
};

const Reservations: React.FC = () => {
  const { reservations, cancelReservation } = useStore();
  const { user } = useAuthGate();

  const mine = user ? reservations.filter((r) => !r.ownerEmail || r.ownerEmail === user.email) : reservations;

  async function onCancel(r: VerifiedReservation) {
    if (!window.confirm(`Cancel reservation ${r.id}?${r.remote ? " This also releases the seats on the booking server." : ""}`)) return;
    const res = await cancelReservation(r.id);
    if (res.ok) toast("Reservation cancelled.", "ok");
    else toast(res.error || "Cancel failed — try again.", "err");
  }

  return (
    <main className="section"><div className="wrap">
      <h2 style={{ textAlign: "left" }}>MY RESERVATIONS</h2>
      <p className="lead" style={{ textAlign: "left", marginLeft: 0 }}>
        Your saved bookings on this device. Screenshot your QR — gate entry needs it plus a valid ID (21+).
      </p>
      {mine.some((r) => r.tampered) && (
        <Notice tone="warn" icon={TriangleAlert}>
          One or more records were modified outside this app and are locked for your protection. If you didn't edit local storage manually, contact the crew on WhatsApp with your Booking ID.
        </Notice>
      )}
      <div style={{ marginTop: 18 }}>
        {mine.length === 0 ? (
          <div className="empty">No reservations yet.<br /><Btn to="/select" variant="primary" style={{ marginTop: 14 }}>Book your first ticket</Btn></div>
        ) : mine.map((r) => <Row key={r.id} r={r} onCancel={onCancel} />)}
      </div>
    </div></main>
  );
};

// tiny local hook so Reservations doesn't hard-require auth import order
import { useAuth as useAuthGate } from "../lib/auth";

export default Reservations;
