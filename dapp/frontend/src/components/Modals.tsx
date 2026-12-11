import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity, Bot, Braces, Brain, CloudSun, Database, FileText, Monitor, Search, Send, Shield, Sparkles, Target, Thermometer, Workflow, X, Zap,
  type LucideIcon,
} from "lucide-react";

function Modal({ title, subtitle, onClose, children, footer, wide, compact }: {
  title: ReactNode;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: string;
  wide?: boolean;
  /** Slim one-line header so diagrams get the vertical space. */
  compact?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-root" role="dialog" aria-modal="true">
      <div className="modal-scrim" onClick={onClose} />
      <div className={`modal ${wide ? "wide" : ""} ${compact ? "compact" : ""}`}>
        <div className="modal-head">
          {compact ? (
            <div className="modal-head-line">
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          ) : (
            <div>
              <div className="lbl">MedTech Weatherwise Agent</div>
              <h2 style={{ marginTop: 6 }}>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          )}
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// Exec-demo copy: a headline and three short points per side, then the before → after shifts.
const PS_SIDES: { kind: "p" | "s"; tag: string; tour: string; head: string; points: string[] }[] = [
  {
    kind: "p", tag: "PROBLEM", tour: "ps-problem",
    head: "Temperature-sensitive shipments spoil before anyone acts.",
    points: ["Implants, heart valves, biologics and vaccines", "Heat waves, freezes and storm holds push them out of range", "Spoiled product is scrapped, and surgeries wait"],
  },
  {
    kind: "s", tag: "SOLUTION", tour: "ps-solution",
    head: "An agent flags at-risk shipments and escalates in seconds.",
    points: ["Checks forecasts, delays and temperature limits", "Finds backup stock, the supplier SOP and who to call", "A person approves every escalation"],
  },
];

const SHIFTS: [string, string][] = [
  ["Temperature risk found too late", "Flagged before product spoils"],
  ["Hours of manual triage", "A ranked list in seconds"],
  ["SOPs buried in PDFs", "The right SOP, cited"],
  ["Slow email chains", "Instant email + SMS alert"],
];

export function ProblemSolutionModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Problem & Solution" onClose={onClose} footer="A person approves every escalation. Demo data is synthetic.">
      <div className="ps-hero">
        {PS_SIDES.map((side) => (
          <div className={`ps-hero-box ${side.kind}`} data-tour={side.tour} key={side.tag}>
            <div className="ps-tag">{side.tag}</div>
            <p>{side.head}</p>
            <ul className="ps-points">
              {side.points.map((pt) => <li key={pt}>{pt}</li>)}
            </ul>
          </div>
        ))}
      </div>

      <div className="ps-rows" data-tour="ps-shifts">
        <div className="ps-row head">
          <span className="from">Today</span>
          <span className="arrow" aria-hidden />
          <span className="to">With the agent</span>
        </div>
        {SHIFTS.map(([from, to]) => (
          <div className="ps-row" key={from}>
            <span className="from">{from}</span>
            <span className="arrow" aria-hidden>→</span>
            <span className="to">{to}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

const OUTCOME_COLUMNS: { heading: string; cards: [string, "primary" | "secondary" | ""][] }[] = [
  {
    heading: "Increase R&D Productivity",
    cards: [["Accelerate Drug Discovery", ""], ["Streamline Clinical Development", ""], ["Build a FAIR Data Platform", ""]],
  },
  {
    heading: "Optimize Supply Chain & Manufacturing",
    cards: [["Create E2E Supply Chain Visibility", "primary"], ["Implement Smart Manufacturing", ""]],
  },
  {
    heading: "Improve Commercial Effectiveness",
    cards: [["Generate Real World Evidence", ""], ["Deliver Provider Next-Best-Action", ""], ["Personalize Patient Engagement", ""]],
  },
];

const BADGE: Record<string, string> = { primary: "This app" };

export function OutcomeMapModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Outcome Maps" onClose={onClose}>
      <h2 className="om-title">
        <span className="di">Data Intelligence</span> Outcome Maps
      </h2>
      <div className="om-frame" data-tour="outcome">
        <div className="om-tab">Life Sciences</div>
        <div className="om-cols">
          {OUTCOME_COLUMNS.map((col) => (
            <div className="om-col" key={col.heading}>
              <div className="om-h">{col.heading}</div>
              {col.cards.map(([label, tone]) => (
                <div className={`om-card ${tone}`} key={label}>
                  {tone && BADGE[tone] && <span className="om-badge">{BADGE[tone]}</span>}
                  {label}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="om-why">
        <div className="p">
          <b>Create E2E Supply Chain Visibility</b>
          This app. Shipments, inventory, suppliers, and SOPs are governed in Unity Catalog and joined with live
          weather, so at-risk loads are flagged early and a person approves every escalation before it is sent.
        </div>
      </div>
    </Modal>
  );
}

// ── Architecture ─────────────────────────────────────────────────────────────
// Sources → ingest → Unity Catalog → agent tools → the agent, with Unity AI Gateway across the top,
// MLflow along the bottom and the app on the right. Fixed 1280×700 canvas, scaled to fit the modal.
// Hover any box to light everything upstream and downstream of it.
const AW = 1280;
const AH = 700;

type ATone = "src" | "ingest" | "uc" | "tool" | "agent" | "lake" | "model";
interface ANode { x: number; y: number; w: number; h: number }
const AN = {
  out: { x: 0, y: 132, w: 204, h: 56 },
  shp: { x: 0, y: 214, w: 204, h: 56 },
  sop: { x: 0, y: 282, w: 204, h: 56 },
  sens: { x: 0, y: 452, w: 204, h: 56 },
  job: { x: 240, y: 248, w: 164, h: 56 },
  zb: { x: 240, y: 452, w: 164, h: 56 },
  tab: { x: 448, y: 214, w: 176, h: 76 },
  onto: { x: 448, y: 298, w: 176, h: 206 },
  vs: { x: 448, y: 512, w: 176, h: 48 },
  wx: { x: 686, y: 136, w: 164, h: 48 },
  uc: { x: 686, y: 196, w: 164, h: 80 },
  alerts: { x: 686, y: 284, w: 164, h: 52 },
  genie: { x: 686, y: 354, w: 164, h: 52 },
  sops: { x: 686, y: 510, w: 164, h: 52 },
  models: { x: 884, y: 44, w: 146, h: 76 },
  agent: { x: 884, y: 160, w: 146, h: 200 },
  lake: { x: 884, y: 404, w: 146, h: 64 },
  g1: { x: 1080, y: 520, w: 200, h: 56 },
} satisfies Record<string, ANode>;
type AId = keyof typeof AN;
type AKey = AId | "app";

const aR = (id: AId) => [AN[id].x + AN[id].w, AN[id].y + AN[id].h / 2] as const;
const aL = (id: AId) => [AN[id].x, AN[id].y + AN[id].h / 2] as const;
const elbow = (a: readonly [number, number], b: readonly [number, number], mx: number) => `M${a[0]} ${a[1]} H${mx} V${b[1]} H${b[0] - 4}`;

const TEAL = "#4fd1c5";
const GENIE = "#e6ab4b";
// Solid = batch / governed reads. Dashed + moving = live stream or a call out.
const AE: { from: AKey; to: AKey; d: string; live?: boolean; tone?: string; both?: boolean }[] = [
  { from: "out", to: "wx", d: "M204 160 H682", live: true, tone: "#6f9cf2" },
  { from: "shp", to: "job", d: elbow(aR("shp"), aL("job"), 222) },
  { from: "sop", to: "job", d: elbow(aR("sop"), aL("job"), 222) },
  { from: "job", to: "tab", d: elbow(aR("job"), aL("tab"), 420) },
  { from: "sens", to: "zb", d: elbow(aR("sens"), aL("zb"), 222), live: true, tone: TEAL },
  // Zerobus lands sensor readings straight in the Delta tables
  { from: "zb", to: "tab", d: elbow(aR("zb"), aL("tab"), 420), live: true, tone: TEAL },
  { from: "tab", to: "vs", d: "M448 252 H443 V536 H444" },
  { from: "tab", to: "uc", d: elbow(aR("tab"), aL("uc"), 652) },
  { from: "onto", to: "genie", d: "M624 380 H682" },
  { from: "vs", to: "sops", d: "M624 536 H682" },
  // every tool reaches the agent through one shared wire (Genie is not one of its tools)
  ...(["wx", "uc", "alerts", "sops"] as const).map((t) => ({ from: t as AKey, to: "agent" as AKey, d: "M852 260 H880", both: true })),
  { from: "models", to: "agent", d: "M957 124 V156", both: true },
  { from: "agent", to: "app", d: "M1034 260 H1076", both: true },
  // synced tables: Delta → Lakebase, for fast app reads
  { from: "tab", to: "lake", d: "M536 592 V612 H957 V472" },
  { from: "lake", to: "app", d: "M1034 436 H1076", both: true },
  // people reach Genie from the app and from Genie One, over the Genie API
  { from: "genie", to: "app", d: "M850 380 H1076", both: true, live: true, tone: GENIE },
  { from: "genie", to: "g1", d: "M850 380 H1062 V548 H1076", both: true, live: true, tone: GENIE },
];
const GUARD_EDGE = AE.findIndex((e) => e.from === "models");

/** Everything upstream and downstream of one box: the boxes and the wires between them. */
function lineage(id: AKey) {
  const nodes = new Set<AKey>([id]);
  const edges = new Set<number>();
  const walk = (cur: AKey, dir: "up" | "down") =>
    AE.forEach((e, i) => {
      const [here, next] = dir === "down" ? [e.from, e.to] : [e.to, e.from];
      if (here !== cur || edges.has(i)) return;
      edges.add(i);
      nodes.add(next);
      walk(next, dir);
    });
  walk(id, "up");
  walk(id, "down");
  return { nodes, edges };
}

const HiCtx = createContext<{ lit: Set<AKey> | null; hover: (id: AKey | null) => void }>({ lit: null, hover: () => {} });
function useHi(id: AKey) {
  const { lit, hover } = useContext(HiCtx);
  return {
    on: { onMouseEnter: () => hover(id), onMouseLeave: () => hover(null) },
    cls: lit ? (lit.has(id) ? "ar-lit" : "ar-dim") : "",
  };
}
const useDim = () => (useContext(HiCtx).lit ? "ar-dim" : "");

function ANodeBox({ id, tone, icon: I, t, s, lines }: { id: AId; tone: ATone; icon: LucideIcon; t: string; s?: string; lines?: string[] }) {
  const n = AN[id];
  const hi = useHi(id);
  return (
    <div {...hi.on} className={`ar-node ar-${tone} ${hi.cls}`} style={{ left: n.x, top: n.y, width: n.w, height: n.h }}>
      <I size={16} className="ar-ic" />
      <div className="ar-txt">
        <div className="t">{t}</div>
        {s && <div className="s">{s}</div>}
        {lines?.map((l) => <div className="l" key={l}>{l}</div>)}
      </div>
    </div>
  );
}

function AFrame({ x, y, w, h, label, cls, tour }: { x: number; y: number; w: number; h: number; label: string; cls: string; tour?: string }) {
  return (
    <div className={`ar-frame ${cls}`} data-tour={tour} style={{ left: x, top: y, width: w, height: h }}>
      <div className="lab">{label}</div>
    </div>
  );
}

/** Genie Ontology: modeled knowledge (defined in UC) + learned knowledge (extracted by Genie). */
function OntologyPanel() {
  const hi = useHi("onto");
  const n = AN.onto;
  const group = (label: string, note: string, chips: string[], learned?: boolean) => (
    <div className="ar-onto-g">
      <div className="h">{label}</div>
      <div className="n">{note}</div>
      <div className="chips">
        {chips.map((c) => <span key={c} className={learned ? "learned" : ""}>{c}</span>)}
      </div>
    </div>
  );
  return (
    <div {...hi.on} className={`ar-node ar-uc ar-onto ${hi.cls}`} style={{ left: n.x, top: n.y, width: n.w, height: n.h }}>
      <div className="ar-onto-t"><Brain size={15} className="ar-ic" /> Genie Ontology</div>
      {group("Modeled knowledge", "defined, governed & certified in UC", ["Metric views", "Domains", "Pages", "Certification"])}
      {group("Learned knowledge", "auto-extracted from assets & usage", ["Metric views", "Dashboards", "SQL queries", "Genie Agents"], true)}
    </div>
  );
}

/** The app: generic layers, no use-case content. */
function AppPanel() {
  const hi = useHi("app");
  return (
    <div {...hi.on} className={`ar-app ${hi.cls}`} style={{ left: 1080, top: 180, width: 200, height: 310 }}>
      <div className="ar-app-h"><Monitor size={13} /> Databricks App</div>
      <div className="ar-layer"><div className="t">Front end</div><div className="s">chat · approvals</div></div>
      <div className="ar-down" aria-hidden>↓</div>
      <div className="ar-layer"><div className="t">Backend API</div><div className="s">runs as the user</div></div>
      <div className="ar-down" aria-hidden>↓</div>
      <div className="ar-two">
        <div className="agents">Agents</div>
        <div className="genie">Genie</div>
      </div>
    </div>
  );
}

function ArchCanvas() {
  const [hovered, setHovered] = useState<AKey | null>(null);
  const graph = useMemo(() => (hovered ? lineage(hovered) : null), [hovered]);
  const ctx = useMemo(() => ({ lit: graph?.nodes ?? null, hover: setHovered }), [graph]);
  return (
    <HiCtx.Provider value={ctx}>
      <ArchBody litEdges={graph?.edges ?? null} />
    </HiCtx.Provider>
  );
}

function ArchBody({ litEdges }: { litEdges: Set<number> | null }) {
  const dim = useDim();
  const lit = useContext(HiCtx).lit;
  const agent = useHi("agent");
  const guardOn = !lit || (lit.has(AE[GUARD_EDGE].from) && lit.has(AE[GUARD_EDGE].to));
  const genieDim = lit && !lit.has("genie") ? "ar-dim" : "";
  return (
    <div className="ar-canvas" style={{ width: AW, height: AH }}>
      <div className="ar-sec" style={{ left: 0, top: 104 }}>Sources</div>
      <AFrame x={222} y={0} w={830} h={AH} label="Databricks" cls="ar-f-dbx" />
      <AFrame x={238} y={32} w={798} h={96} label="Unity AI Gateway · governed model access" cls="ar-f-gw" />
      {/* walkthrough spotlight: the gateway frame plus its capability callouts */}
      <div data-tour="arch-gateway" className="ar-tour" style={{ left: 232, top: 26, width: 1048, height: 108 }} />
      <div className={`ar-gw-note ${dim}`} style={{ left: 254, top: 62 }}>
        model service <b>weatherwise_llm</b> · agent SP EXECUTE
        <br />
        inference table <b>weatherwise_llm_payload</b>
      </div>
      <AFrame x={438} y={180} w={196} h={412} label="Unity Catalog" cls="ar-f-uc" tour="arch-uc" />
      <AFrame x={672} y={2} w={196} h={590} label="Agent tools" cls="ar-f-tools" />

      <svg className="ar-wires" width={AW} height={AH} aria-hidden>
        <defs>
          <marker id="ar-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#7d93a8" />
          </marker>
          <marker id="ar-arrow-lit" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#f2725e" />
          </marker>
        </defs>
        {AE.map((e, i) => ({ e, i, on: !!litEdges?.has(i) }))
          .sort((a, b) => Number(a.on) - Number(b.on))
          .map(({ e, i, on }) => {
            const m = on ? "url(#ar-arrow-lit)" : "url(#ar-arrow)";
            return (
              <path
                key={i}
                d={e.d}
                fill="none"
                stroke={on ? "#f2725e" : e.tone ?? "#4d6378"}
                strokeWidth={on ? 2.2 : 1.6}
                opacity={litEdges && !on ? 0.2 : 1}
                className={e.live ? "ar-dash" : undefined}
                markerEnd={m}
                markerStart={e.both ? m : undefined}
              />
            );
          })}
      </svg>

      {/* gateway capabilities: callouts hanging off its right edge */}
      <div className={`ar-callouts ${dim}`} style={{ left: 1036, top: 34, width: 244, height: 92 }}>
        {([
          ["Cost controls", "budgets · rate limits", Target],
          ["Policies", "guardrails · permissions", Shield],
          ["Observability", "usage · inference tables", Activity],
        ] as const).map(([t, s, I]) => (
          <div key={t} className="ar-callout">
            <span className="dot" />
            <span className="lead" />
            <I size={13} />
            <div>
              <div className="t">{t}</div>
              <div className="s">{s}</div>
            </div>
          </div>
        ))}
      </div>
      <span className={`ar-guard ${guardOn ? "" : "ar-dim"}`} style={{ left: 957, top: 140 }}><Shield size={11} /></span>

      <ANodeBox id="out" tone="src" icon={CloudSun} t="Outside world" s="weather · Open-Meteo" />
      <ANodeBox id="shp" tone="src" icon={Database} t="Shipments & inventory" s="synthetic data" />
      <ANodeBox id="sop" tone="src" icon={FileText} t="Supplier SOPs" s="escalation documents" />
      <ANodeBox id="sens" tone="src" icon={Thermometer} t="Shipment sensor loggers" s="temp · humidity · GPS" />

      <ANodeBox id="job" tone="ingest" icon={Workflow} t="Lakeflow Job" s="loads the data" />
      <ANodeBox id="zb" tone="ingest" icon={Zap} t="Zerobus Ingest" s="gRPC · no Kafka" />

      <ANodeBox id="tab" tone="uc" icon={Database} t="Delta tables" lines={["shipments · inventory", "suppliers", "shipment_sensor_readings"]} />
      <OntologyPanel />
      <ANodeBox id="vs" tone="uc" icon={Search} t="Vector Search" lines={["supplier_sops_vs_index"]} />
      <div className={`ar-pill ${dim}`} style={{ left: 474, top: 568 }}>lineage · end to end</div>

      <ANodeBox id="wx" tone="tool" icon={CloudSun} t="check_weather" s="Open-Meteo" />
      <ANodeBox id="uc" tone="tool" icon={Braces} t="UC functions" lines={["get_shipments", "get_backup_inventory", "get_supplier_details", "temp_gap"]} />
      <ANodeBox id="alerts" tone="tool" icon={Send} t="Alerts" s="Mailgun · Twilio" lines={["send_email · send_sms"]} />
      <ANodeBox id="genie" tone="tool" icon={Sparkles} t="Genie agent" s="Genie API" lines={["people only"]} />
      <ANodeBox id="sops" tone="tool" icon={Search} t="SOP search" s="Vector Search" lines={["search_supplier_sops"]} />

      <ANodeBox id="models" tone="model" icon={Sparkles} t="Models" s="model service" lines={["weatherwise_llm", "→ GPT 5.6"]} />
      <div
        {...agent.on}
        className={`ar-agent ${agent.cls}`}
        style={{ left: AN.agent.x, top: AN.agent.y, width: AN.agent.w, height: AN.agent.h }}
      >
        <Bot size={28} />
        <div className="t">WeatherWise agent</div>
        <div className="s">Model Serving</div>
        <div className="n">ResponsesAgent · tool calling</div>
      </div>
      <ANodeBox id="lake" tone="lake" icon={Database} t="Lakebase" s="synced tables" lines={["fast app reads"]} />
      <div className={`ar-pill genie ${genieDim}`} style={{ left: 892, top: 371 }}>Genie API</div>

      <div className={`ar-mlflow ${dim}`} style={{ left: 238, top: 636, width: 798, height: 44 }}>
        <Activity size={16} />
        <b>MLflow</b>
        <span>traces every run · evaluation</span>
      </div>

      <AppPanel />
      <div className="ar-sec center" style={{ left: 1080, top: 497, width: 200 }}>people approve</div>
      <ANodeBox id="g1" tone="tool" icon={Sparkles} t="Genie One" s="ask any data question" />
    </div>
  );
}

export function ArchitectureModal({ onClose }: { onClose: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / AW)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <Modal
      title="Architecture"
      subtitle="Temperature-controlled logistics data to a governed escalation, all on Databricks · bldemos.agentbricks_weatherwise"
      onClose={onClose}
      wide
      compact
      footer="UC Unity Catalog · SOP standard operating procedure · gRPC remote procedure call protocol · SP service principal · API application programming interface · GPS global positioning system · MLflow machine learning lifecycle platform"
    >
      <div ref={wrap} className="ar-wrap" data-tour="architecture" style={{ height: AH * scale }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: AW }}>
          <ArchCanvas />
        </div>
      </div>
    </Modal>
  );
}
