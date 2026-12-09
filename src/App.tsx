// B-CEYLON NEXT — app root: router + providers + global chrome.
import React, { useEffect } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import { StoreProvider } from "./lib/store";
import { Footer, GlobalFx, Nav } from "./components/chrome";
import { ToastHost, Btn } from "./components/ui";
import Home from "./pages/Home";
import Event from "./pages/Event";
import Select from "./pages/Select";
import Checkout from "./pages/Checkout";
import Confirmation from "./pages/Confirmation";
import Reservations from "./pages/Reservations";
import Ticket from "./pages/Ticket";
import Login from "./pages/Login";
import Account from "./pages/Account";

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [pathname]);
  return null;
};

const NotFound: React.FC = () => (
  <main className="section"><div className="wrap">
    <h2>LOST THE PLOT?</h2>
    <div className="empty">This page doesn't exist.<br /><Btn to="/" variant="primary" style={{ marginTop: 14 }}>Back to discovery</Btn></div>
  </div></main>
);

import { ErrorBoundary } from "./components/ErrorBoundary";

const App: React.FC = () => (
  <ErrorBoundary>
    <HashRouter>
      <AuthProvider>
        <StoreProvider>
          <ScrollToTop />
          <GlobalFx />
          <Nav />
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/event" element={<Event />} />
          <Route path="/select" element={<Select />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/confirmation" element={<Confirmation />} />
          <Route path="/reservations" element={<Reservations />} />
          <Route path="/ticket/:id" element={<Ticket />} />
          <Route path="/login" element={<Login />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
          <Footer />
          <ToastHost />
        </StoreProvider>
      </AuthProvider>
    </HashRouter>
  </ErrorBoundary>
);

export default App;
