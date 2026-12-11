/**
 * Guided walkthrough — one short point per step. Each step spotlights a
 * `[data-tour="…"]` element.
 *
 *   modal        — open this demo-bar modal for the step (closed again after)
 *   assist       — open the assistant drawer on this tab (closed on steps without it)
 *   clickOnNext  — click this data-tour element when the presenter presses Next
 *   fallback     — spotlight this element if the target hasn't appeared after a few seconds
 *   dock         — park the popover top-right instead of next to the target ("bottom": bottom-right)
 *   side         — "left": put the popover to the left of the target (for the drawer)
 *   waiting      — line shown while the target hasn't appeared yet
 *
 * Keep titles to a few words and the line to one sentence or two.
 */
export type TourModal = "ps" | "om" | "arch";

export interface TourStep {
  target: string;
  title: string;
  line: string;
  chapter: keyof typeof CHAPTER;
  modal?: TourModal;
  assist?: "agent" | "genie";
  clickOnNext?: string;
  fallback?: string;
  dock?: boolean | "bottom";
  side?: "left";
  waiting?: string;
  nextLabel?: string;
}

export const CHAPTER = {
  intro: "The big picture",
  network: "The command center",
  agent: "The WeatherWise agent",
  genie: "Ask Genie",
  finale: "How it's built",
};

export const TOUR: TourStep[] = [
  { chapter: "intro", modal: "ps", target: "ps-problem", title: "The problem", line: "Heart valves, stents and tissue grafts are scrapped if they get too warm or too cold in transit, and no one knows until it lands." },
  { chapter: "intro", modal: "ps", target: "ps-solution", title: "The solution", line: "An agent that spots at-risk shipments and escalates in seconds. A person approves every escalation." },

  { chapter: "network", target: "kpis", title: "The network at a glance", line: "Every shipment by status, from governed Unity Catalog tables. Click a tile to filter the map and the table." },
  { chapter: "network", target: "map", title: "Routes colored by risk", line: "Red is out of temperature range, amber is delayed, green is on track." },
  { chapter: "network", target: "row-first", title: "Riskiest first", line: "Each logger streams in through Zerobus. Out-of-range sensors come first, then delays, then STAT. Click a row to see it on the map." },

  { chapter: "agent", target: "row-ask-first", clickOnNext: "row-ask-first", nextLabel: "Ask the agent ›", title: "Ask the agent", line: "One click hands this shipment to the WeatherWise agent." },
  { chapter: "agent", assist: "agent", target: "assist-agent", side: "left", title: "It works through the steps", line: "Governed UC functions, the live forecast and SOP search. Each step shows its request and response." },
  { chapter: "agent", assist: "agent", target: "agent-input", side: "left", title: "Then let it act", line: "Ask it to email the supplier SOP and text the team. Add your own email and phone to the prompt." },

  { chapter: "genie", assist: "genie", target: "genie-q-1", fallback: "assist-genie", clickOnNext: "genie-q-1", nextLabel: "Ask Genie ›", side: "left", title: "Ask the data anything", line: "Anyone can ask the same governed tables in plain English." },
  { chapter: "genie", assist: "genie", target: "genie-answer", fallback: "assist-genie", side: "left", waiting: "Genie is querying…", title: "An answer, with the SQL", line: "Genie runs as you, under Unity Catalog permissions, and shows the SQL it ran." },

  { chapter: "finale", modal: "arch", target: "architecture", dock: "bottom", title: "One platform, wired end to end", line: "Data lands in Unity Catalog. The agent calls governed tools and models, and people approve in the app." },
  { chapter: "finale", modal: "arch", target: "arch-gateway", dock: "bottom", title: "Every model call is governed", line: "Unity AI Gateway adds cost controls, policies and observability to every model call." },
  { chapter: "finale", modal: "arch", target: "arch-uc", dock: "bottom", title: "One governed thread", line: "Delta tables, the Genie Ontology and Vector Search live in Unity Catalog. The agent and Genie share them." },
  { chapter: "finale", modal: "om", target: "outcome", dock: true, title: "Where it fits", line: "End-to-end supply chain visibility: fewer scrapped products and faster escalations when the weather turns." },
];
