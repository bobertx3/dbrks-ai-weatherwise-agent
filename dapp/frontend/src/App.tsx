import { useEffect, useRef, useState } from "react";
import { BookOpen, Bot, Compass, ExternalLink, LayoutDashboard, Mic, Network, RotateCcw, Sparkles, Workflow } from "lucide-react";
import { getJSON, type Health } from "./api";
import CommandCenter from "./components/CommandCenter";
import AssistantDrawer, { type AssistTab } from "./components/AssistantDrawer";
import { ArchitectureModal, OutcomeMapModal, ProblemSolutionModal } from "./components/Modals";
import Walkthrough from "./components/Walkthrough";

type ModalKey = "ps" | "om" | "arch" | null;

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKey>(null);
  const [assistOpen, setAssistOpen] = useState(false);
  const [touring, setTouring] = useState(false);
  // Bumping this remounts the assistant, clearing both conversations (Reset demo / walkthrough start).
  const [resetKey, setResetKey] = useState(0);

  const resetDemo = () => {
    setModal(null);
    setAssistOpen(false);
    setPending(null);
    setResetKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggleTour = () => {
    if (!touring) resetDemo();
    setTouring((t) => !t);
  };
  const tourRef = useRef(toggleTour);
  tourRef.current = toggleTour;

  // "T" starts or ends the walkthrough (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "t" || e.key === "T") tourRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Click outside the assistant (or press Esc) to dismiss it. Controls that send something to the
  // assistant carry data-keep-assist so they don't close it. The chat stays mounted, so nothing is lost.
  useEffect(() => {
    if (!assistOpen) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || t.closest(".assist") || t.closest("[data-keep-assist]") || t.closest(".modal-root")) return;
      setAssistOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAssistOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [assistOpen]);
  const [assistTab, setAssistTab] = useState<AssistTab>("agent");
  const [pending, setPending] = useState<{ id: number; text: string } | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  // The header is sticky; publish its height so the drawer and table header can stick just below it.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      document.documentElement.style.setProperty("--topbar-h", `${el.getBoundingClientRect().height}px`),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    getJSON<Health>("/api/health")
      .then(setHealth)
      .catch((e: Error) => setHealthError(e.message));
  }, []);

  const agentOn = !!health?.agent_configured;
  const genieOn = !!health?.genie_configured;

  return (
    <div className="app">
      <header className="topbar" ref={headerRef}>
        <div className="brand">
          <div className="eyebrow">
            <span className={`dot ${agentOn ? "" : "off"}`} />
            {agentOn ? "AGENT LIVE" : "AGENT NOT CONFIGURED"}<span className="eyebrow-cat"> · {health?.catalog ?? "…"}</span>
          </div>
          <h1>
            MEDTECH <span className="coral">Weatherwise</span> Agent <span className="tagline">- Intelligent Supply Chain</span>
          </h1>
          <p>Temperature-controlled logistics for surgical supplies. Protect every shipment in transit and escalate before it spoils.</p>
        </div>
        <div className="actions">
          {health?.dashboard_url && (
            <a className="btn" href={health.dashboard_url} target="_blank" rel="noopener noreferrer" title="Open the WeatherWise AI/BI dashboard (new tab)">
              <LayoutDashboard size={13} /> <span className="bl shrink">Dashboard</span> <ExternalLink size={11} />
            </a>
          )}
          {health?.genie_one_url && (
            <a className="btn genie" href={health.genie_one_url} target="_blank" rel="noopener noreferrer" title="Open Genie One in Databricks (new tab)">
              <Sparkles size={13} /> <span className="bl">Genie One</span> <ExternalLink size={11} />
            </a>
          )}
          <button data-keep-assist className={`btn coral-solid ${assistOpen ? "active" : ""}`} onClick={() => setAssistOpen((o) => !o)}>
            <Bot size={13} /> <span className="bl-ask">Ask WeatherWise</span><span className="bl-ask-short">Ask</span>
          </button>
        </div>
        {/* demo bar — presenter aids */}
        <nav className="demobar" aria-label="Presenter">
          <button className={`demo-btn primary ${touring ? "on" : ""}`} onClick={toggleTour} title="Start or end the guided walkthrough (T)">
            <Compass size={13} /> Walkthrough <span className="demo-key">(T)</span>
          </button>
          <span className="demo-sep" />
          <button className="demo-btn" onClick={() => setModal("ps")}>
            <BookOpen size={13} /> Problem &amp; Solution
          </button>
          <button className="demo-btn" onClick={() => setModal("om")}>
            <Network size={13} /> Outcome Maps
          </button>
          <button className="demo-btn" onClick={() => setModal("arch")}>
            <Workflow size={13} /> Architecture
          </button>
          <button
            className="demo-btn"
            title="Open the SA talk track and FAQs in a small window"
            onClick={() => window.open("/talk-track.html", "ww-talk-track", "popup,width=560,height=820,left=40,top=60")}
          >
            <Mic size={13} /> Talk Track &amp; FAQs
          </button>
          <button className="demo-btn reset" onClick={() => { setTouring(false); resetDemo(); }} title="Close everything and clear both conversations">
            <RotateCcw size={12} /> Reset demo
          </button>
        </nav>
      </header>

      {healthError && <div className="notice" style={{ margin: 16 }}>Could not reach the API: {healthError}</div>}

      <div className="body-row">
      <div className="stage">
        <main className="command">
          <CommandCenter
            warehouseOk={health ? health.warehouse_configured : null}
            onAsk={(text) => {
              setAssistTab("agent");
              setAssistOpen(true);
              setPending({ id: Date.now(), text });
            }}
          />
        </main>
      </div>
      <AssistantDrawer
        key={resetKey}
        open={assistOpen}
        tab={assistTab}
        onTab={setAssistTab}
        onClose={() => setAssistOpen(false)}
        agentEnabled={agentOn}
        genieEnabled={genieOn}
        pending={pending}
      />
      </div>

      {modal === "ps" && <ProblemSolutionModal onClose={() => setModal(null)} />}
      {modal === "om" && <OutcomeMapModal onClose={() => setModal(null)} />}
      {modal === "arch" && <ArchitectureModal onClose={() => setModal(null)} />}
      <Walkthrough
        open={touring}
        onClose={() => setTouring(false)}
        modal={modal}
        setModal={setModal}
        setAssist={(t) => {
          if (t) setAssistTab(t);
          setAssistOpen(!!t);
        }}
      />
    </div>
  );
}
