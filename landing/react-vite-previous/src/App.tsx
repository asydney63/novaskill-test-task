import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { TopBar, Hero } from "./components/Hero";
import { Dynamics } from "./components/Dynamics";
import { Team } from "./components/Team";
import { FunnelBlock } from "./components/Funnel";
import { Staffing } from "./components/Staffing";
import { Decision } from "./components/Decision";
import type { FunnelId, PeriodId } from "./data/report";

const RecommendationModal = lazy(() => import("./components/RecommendationModal"));

export default function App() {
  const [period, setPeriod] = useState<PeriodId>("aug");
  const [funnel, setFunnel] = useState<FunnelId>("warm");
  const [shift, setShift] = useState<number>(7);
  const [modalOpen, setModalOpen] = useState(false);
  const lastFocus = useRef<HTMLElement | null>(null);

  const openModal = useCallback(() => {
    lastFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setModalOpen(true);
  }, []);
  const closeModal = useCallback(() => {
    setModalOpen(false);
    lastFocus.current?.focus();
  }, []);
  const gotoDecision = useCallback(() => {
    setModalOpen(false);
    document.getElementById("decision")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    document.body.classList.toggle("modal-open", modalOpen);
    return () => document.body.classList.remove("modal-open");
  }, [modalOpen]);

  return (
    <>
      <TopBar onReco={openModal} />
      <main id="top">
        <Hero onReco={openModal} />
        <Dynamics period={period} onPeriod={setPeriod} />
        <Team />
        <FunnelBlock period={period} funnel={funnel} onFunnel={setFunnel} />
        <Staffing shift={shift} onShift={setShift} />
        <Decision onReco={openModal} />
      </main>
      {modalOpen && (
        <Suspense fallback={null}>
          <RecommendationModal onClose={closeModal} onGoto={gotoDecision} />
        </Suspense>
      )}
    </>
  );
}
